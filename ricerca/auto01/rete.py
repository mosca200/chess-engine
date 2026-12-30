"""AUTO-01. Solo apprendimento CUDA, nessun accesso alle partite finali."""
import gzip
import hashlib
import json
import os
from pathlib import Path
import platform
import struct
import subprocess
import sys
import time

os.environ["CUBLAS_WORKSPACE_CONFIG"] = ":4096:8"
import numpy as np
import torch
from torch import nn

DEVICE = "cuda:0"
N, H = 782, 8
MAGIC = b"ANDNET01"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def salva(path, data):
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("wb") as stream:
        stream.write(data)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(tmp, path)


def json_out(obj):
    return (json.dumps(obj, indent=2, ensure_ascii=False) + "\n").encode()


def setup():
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA obbligatoria")
    torch.use_deterministic_algorithms(True)
    torch.set_num_threads(1)
    torch.backends.cuda.matmul.allow_tf32 = False
    torch.backends.cudnn.allow_tf32 = False
    prop = torch.cuda.get_device_properties(0)
    if "RTX 3090" not in prop.name or prop.total_memory < 23 * 2**30:
        raise RuntimeError("Dispositivo non autorizzato")
    driver = subprocess.check_output(["nvidia-smi", "--id=0", "--query-gpu=driver_version",
                                      "--format=csv,noheader"], text=True).strip()
    return dict(python=platform.python_version(), torch=str(torch.__version__), numpy=np.__version__,
                cuda=torch.version.cuda, gpu=prop.name, memoria=prop.total_memory, driver=driver,
                capability=list(torch.cuda.get_device_capability(0)), deterministico=True, tf32=False)


def indici(fen):
    rows, side, rights, ep, _, _ = fen.split()
    for r, line in enumerate(rows.split("/")):
        x = 0
        for p in line:
            if p.isdigit():
                x += int(p)
            else:
                yield 64 * "PNBRQKpnbrqk".index(p) + 8 * (7 - r) + x
                x += 1
        assert x == 8
    yield 768 + int(side == "b")
    for p in rights:
        if p != "-":
            yield 770 + "KQkq".index(p)
    if ep != "-":
        yield 774 + "abcdefgh".index(ep[0])


# Arrotondamento con gradiente identità. La rete usata per l'ottimizzazione
# vede già gli stessi coefficienti interi che saranno caricati nel motore.
def quant(x):
    y = torch.sign(x) * torch.floor(torch.abs(x) + 0.5)
    return x + (y - x).detach()


class Rete(nn.Module):
    def __init__(self, base=None):
        super().__init__()
        if base is None:
            w = torch.randn(N + 1, H, device=DEVICE) * .035
            w[-1] = .35
            v = torch.tensor([.25, -.25] * 4 + [0.], device=DEVICE)
        else:
            assert base[:8] == MAGIC and len(base) == 8 + 2 * ((N + 1) * H + H + 1)
            t = torch.tensor(np.frombuffer(base[8:], dtype="<i2").copy(), device=DEVICE)
            w = t[:(N + 1) * H].reshape(N + 1, H).float() / 1024
            v = t[-H-1:].float() / 128
        self.w, self.v = nn.Parameter(w), nn.Parameter(v)

    def coefficients(self):
        return quant(self.w * 1024), quant(self.v * 128)

    def forward(self, x):
        w, v = self.coefficients()
        h = (x @ w[:-1] + w[-1]).clamp(0, 1024)
        return quant((h @ v[:-1]) / 1024 + v[-1]).clamp(-96, 96)

    @torch.no_grad()
    def bounds(self):
        self.w.clamp_(-.75, .75)
        self.v.clamp_(-2, 2)
        self.v[-1].clamp_(-1, 1)

    @torch.no_grad()
    def export(self):
        return MAGIC + b"".join(z.cpu().numpy().astype("<i2").tobytes() for z in self.coefficients())


def prova():
    env = setup()
    torch.manual_seed(1101)
    m = Rete()
    x = torch.zeros(512, N, device=DEVICE)
    x[:, [0, 85, 768]] = 1
    opt = torch.optim.Adam(m.parameters(), lr=.005)
    prima = sha(m.export())
    torch.cuda.synchronize()
    start = time.perf_counter_ns()
    loss = ((m(x) - 25) / 96).square().mean()
    loss.backward()
    opt.step()
    m.bounds()
    torch.cuda.synchronize()
    ns = time.perf_counter_ns() - start
    dopo = sha(m.export())
    assert prima != dopo and m.w.is_cuda and m.v.is_cuda
    print(json.dumps(dict(ambiente=env, prima=prima, dopo=dopo, ns=ns,
                          picco=torch.cuda.max_memory_allocated(), dispositivo=str(m.w.device))))


def carica(path):
    data = gzip.decompress(path.read_bytes())
    rows = json.loads(data)
    x = np.zeros((len(rows), N), dtype=np.float32)
    y = np.zeros((len(rows), 2), dtype=np.float32)
    for i, row in enumerate(rows):
        x[i, list(indici(row["fen"]))] = 1
        y[i] = row["C"], row["target"]
    assert np.isfinite(y).all() and (y[:, 1] >= 0).all() and (y[:, 1] <= 1).all()
    return rows, torch.from_numpy(x).to(DEVICE), torch.from_numpy(y).to(DEVICE), sha(data)


def addestra(nome, area, out):
    env = setup()
    assert env == json.loads((out / "gpu.json").read_text())["ambiente"]
    primo = nome == "G1"
    seed, steps, lr, replay = (11011, 2400, .003, 512) if primo else (11012, 400, .0007, 384)
    torch.manual_seed(seed)
    train = out / "ordinari.json.gz"
    righe, x, y, ordinari = carica(train)
    assert len(righe) == 55160
    # Stessa probabilità per ogni partita e per ogni sua semimossa interna.
    ids = np.asarray([r["id"] for r in righe])
    counts = np.bincount(ids)[1:]
    assert len(counts) == 480 and counts.min() > 0 and np.all(ids[1:] >= ids[:-1])
    rng = np.random.default_rng(seed)
    game = rng.integers(len(counts), size=(steps, replay))
    indices = np.cumsum(counts)[game] - counts[game] + rng.integers(counts[game])
    indices = torch.tensor(indices, device=DEVICE, dtype=torch.long)
    extra = base = None
    if not primo:
        base = (out / "G1" / "rete.bin").read_bytes()
        rows, u, v, extra = carica(out / (nome + "-figli.json.gz"))
        assert len(rows) == 512
        # Quattro lotti consecutivi coprono tutte le coppie, in pari numero.
        batches = np.stack([rng.permutation(256) for _ in range(steps // 4)]).reshape(steps, 64)
        coppie = torch.tensor(np.stack((2*batches, 2*batches+1), axis=-1).reshape(steps, 128),
                              device=DEVICE, dtype=torch.long)
    model = Rete(base)
    prima = sha(model.export())
    assert primo or prima == sha(base)
    ott = torch.optim.Adam(model.parameters(), lr=lr, foreach=False)
    dati = dict(nome=nome, ambiente=env, partenza=prima, ordinari=ordinari, nuovi=extra,
                seed=seed, passi=steps, lr=lr, batch=512, righeReplay=replay,
                aggiornamenti=[], picco=0, ns=0)
    checkpoint = area / (nome + ".pt")
    inizio = 0
    if checkpoint.exists():
        stato = torch.load(checkpoint, weights_only=True, map_location="cpu")
        for key in ["nome", "ambiente", "partenza", "ordinari", "nuovi", "seed", "passi", "lr"]:
            assert stato["dati"][key] == dati[key]
        dati = stato["dati"]
        inizio = stato["passo"]
        model.load_state_dict(stato["rete"])
        ott.load_state_dict(stato["ott"])
    torch.cuda.reset_peak_memory_stats()
    torch.cuda.synchronize()
    tempo = time.perf_counter_ns()
    for i in range(inizio, steps):
        a, b = x[indices[i]], y[indices[i]]
        if not primo:
            a = torch.cat((a, u[coppie[i]]))
            b = torch.cat((b, v[coppie[i]]))
        ott.zero_grad(set_to_none=True)
        delta = model(a)
        loss = nn.functional.binary_cross_entropy_with_logits(
            (b[:, 0] + delta) / 180, b[:, 1]) + .02 * (delta / 96).square().mean()
        loss.backward()
        ott.step()
        model.bounds()
        if (i + 1) % 100 == 0:
            torch.cuda.synchronize()
            dati["ns"] += time.perf_counter_ns() - tempo
            assert torch.isfinite(loss) and model.w.is_cuda and model.v.is_cuda
            dati["picco"] = max(dati["picco"], torch.cuda.max_memory_allocated())
            dati["aggiornamenti"].append(dict(passo=i+1, perditaLotto=loss.item(), sha=sha(model.export())))
            tmp = checkpoint.with_suffix(".pt.tmp")
            torch.save(dict(passo=i+1, rete=model.state_dict(), ott=ott.state_dict(), dati=dati), tmp)
            os.replace(tmp, checkpoint)
            torch.cuda.synchronize()
            tempo = time.perf_counter_ns()
    binary = model.export()
    dati["sha256"] = sha(binary)
    assert dati["sha256"] != prima
    with torch.no_grad():
        raw = torch.cat([model(x)] if primo else [model(x), model(u)])
        assert torch.isfinite(raw).all()
        delta = raw.cpu().numpy().astype("<i2").tobytes()
    dati["parita"] = dict(n=len(delta)//2, sha256=sha(delta), tolleranzaCp=0)
    dest = area / ("export-" + nome)
    dest.mkdir(exist_ok=True)
    salva(dest / "rete.bin", binary)
    salva(dest / "correzioni.i16", delta)
    salva(dest / "training.json", json_out(dati))
    print(nome, dati["sha256"], dati["ns"], dati["picco"])


if __name__ == "__main__":
    if sys.argv[1:] == ["prova"]:
        prova()
    else:
        assert sys.argv[1] in ("G1", "G2", "R") and len(sys.argv) == 4
        addestra(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))