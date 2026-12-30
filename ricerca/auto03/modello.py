"""AUTO-03 · Politica di spesa di Andrea, addestramento batch sulla RTX 3090."""
import hashlib
import json
import os
from pathlib import Path
import platform
import sys
import time

os.environ["CUBLAS_WORKSPACE_CONFIG"] = ":4096:8"
import torch

D, H, K = 20, 16, 6
Q, S = 8192, 8192**2
SEED, STEPS = 13021, 240
MAX_NS = 120_000_000_000
DEVICE = "cuda:0"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def salva(path, data):
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("wb") as stream:
        stream.write(data)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(tmp, path)


def avvia():
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA obbligatoria")
    torch.use_deterministic_algorithms(True)
    torch.set_num_threads(1)
    torch.backends.cuda.matmul.allow_tf32 = False
    torch.backends.cudnn.allow_tf32 = False
    prop = torch.cuda.get_device_properties(0)
    if "RTX 3090" not in prop.name or prop.total_memory < 23 * 2**30:
        raise RuntimeError("Richiesta la RTX 3090")
    torch.manual_seed(SEED)
    torch.set_default_dtype(torch.float64)
    return dict(python=platform.python_version(), torch=str(torch.__version__),
                cuda=torch.version.cuda, gpu=prop.name, memoria=prop.total_memory,
                device=DEVICE, deterministico=True, tf32=False)


# Arrotondamento anche in addestramento, con gradiente identità.
def quant(p, scale):
    rounded = torch.round(p * scale) / scale
    return rounded.detach() + (p - p.detach())


class Politica(torch.nn.Module):
    def __init__(self, x):
        super().__init__()
        self.mu = x.mean(dim=0)
        self.sigma = x.std(dim=0, correction=0).clamp_min(1.)
        self.w = torch.nn.Parameter(torch.randn(D, H, device=DEVICE) * .18)
        self.b = torch.nn.Parameter(torch.full((H,), .1, device=DEVICE))
        self.v = torch.nn.Parameter(torch.randn(H, K, device=DEVICE) * .01)
        self.c = torch.nn.Parameter(torch.zeros(K, device=DEVICE))
        self.limita()

    @torch.no_grad()
    def limita(self):
        for p in self.parameters():
            p.clamp_(-1., 1.)

    def coefficienti(self):
        w = quant(self.w / self.sigma[:, None], Q)
        b = quant(self.b - self.mu @ w, Q)
        return w, b, quant(self.v, Q), quant(self.c, S)

    def forward(self, x):
        w, b, v, c = self.coefficienti()
        return torch.relu(x @ w + b) @ v + c

    @torch.no_grad()
    def esporta(self):
        w, b, v, c = self.coefficienti()
        righe = torch.cat([b[:, None], w.T, v], dim=1)
        return dict(righe=(righe * Q).long().tolist(), finale=(c * S).long().tolist())


def impronta(model):
    return sha(json.dumps(model.esporta(), separators=(",", ":")).encode())


def addestra(area):
    ambiente = avvia()
    data = (area / "input.json").read_bytes()
    righe = json.loads(data)
    # Solo esempi con punto decisionale. La validazione è priva di etichette.
    campione = [(x, y) for x, y in righe if y is not None]
    x = torch.tensor([a for a, _ in campione], device=DEVICE, dtype=torch.float64)
    y = torch.tensor([b for _, b in campione], device=DEVICE, dtype=torch.float64)
    assert x.shape == (len(campione), D) and len(campione) > 0
    assert y.shape == (len(campione), K)
    inizio = time.perf_counter_ns()
    model = Politica(x)
    ott = torch.optim.Adam(model.parameters(), lr=.01, foreach=False)
    dati = dict(ambiente=ambiente, inizio=impronta(model), ingresso=sha(data),
                seed=SEED, passi=STEPS, lr=.01, lambdaL2=.00005, n=len(campione),
                pesi=[1., 1., .125, .125, .125, .125], limiteNs=MAX_NS,
                ns=0, picco=0, aggiornamenti=[])
    cp = area / "passo.pt"
    passo = 0
    if cp.exists():
        stato = torch.load(cp, map_location="cpu", weights_only=True)
        for k in ["ambiente", "inizio", "ingresso", "seed", "passi", "lr", "lambdaL2",
                  "pesi", "limiteNs", "n"]:
            assert stato["dati"][k] == dati[k]
        dati = stato["dati"]
        passo = dati["aggiornamenti"][-1]["passo"]
        model.load_state_dict(stato["rete"])
        ott.load_state_dict(stato["ott"])
        assert impronta(model) == dati["aggiornamenti"][-1]["sha256"]
    peso = torch.tensor(dati["pesi"], device=DEVICE)
    torch.cuda.reset_peak_memory_stats()
    torch.cuda.synchronize()
    # Controllo conservativo. La finestra include anche attese e salvataggi.
    fine = inizio + MAX_NS - dati["ns"]
    start = time.perf_counter_ns()
    for i in range(passo, STEPS):
        if time.perf_counter_ns() >= fine - 1_000_000_000:
            raise TimeoutError("Limite CUDA raggiunto, non esportare un modello parziale")
        ott.zero_grad(set_to_none=True)
        mse = (model(x) - y).square().mean(dim=0)
        loss = (mse * peso).sum() + dati["lambdaL2"] * (model.w.square().sum() + model.v.square().sum())
        loss.backward()
        ott.step()
        model.limita()
        torch.cuda.synchronize()
        if (i + 1) % 40 == 0:
            dati["ns"] += time.perf_counter_ns() - start
            if time.perf_counter_ns() >= fine or dati["ns"] >= MAX_NS:
                raise TimeoutError("Finestra CUDA esaurita")
            assert torch.isfinite(loss) and all(p.is_cuda for p in model.parameters())
            dati["picco"] = max(dati["picco"], torch.cuda.max_memory_allocated())
            dati["aggiornamenti"].append(dict(passo=i+1, msePrima=mse.tolist(), sha256=impronta(model)))
            tmp = cp.with_suffix(".pt.tmp")
            torch.save(dict(rete=model.state_dict(), ott=ott.state_dict(), dati=dati), tmp)
            os.replace(tmp, cp)
            torch.cuda.synchronize()
            start = time.perf_counter_ns()
    assert dati["inizio"] != impronta(model)
    with torch.no_grad():
        tutti = torch.tensor([a for a, _ in righe], device=DEVICE, dtype=torch.float64)
        raw = model(tutti) * S
        assert torch.equal(raw, raw.round()) and torch.max(raw.abs()) < 2**43
        valori = raw.cpu().numpy().astype("<i8").tobytes()
        dati["parita"] = dict(n=len(righe), sha256=sha(valori), tolleranza=0)
    salva(area / "cuda.json", json.dumps(dict(dati=dati, rete=model.esporta())).encode())


if __name__ == "__main__":
    assert len(sys.argv) == 2
    addestra(Path(sys.argv[1]))
