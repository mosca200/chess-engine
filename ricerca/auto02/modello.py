"""AUTO-02 · Un aggiornamento CUDA deterministico, senza segnali della finale."""
import hashlib
import json
import os
from pathlib import Path
import platform
import sys
import time

os.environ["CUBLAS_WORKSPACE_CONFIG"] = ":4096:8"
import torch

D, H, Q = 24, 12, 8192
SEED, STEPS = 12021, 160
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


# Arrotondamento al più vicino con parità in caso di equidistanza.
# Nel solo calcolo dei gradienti l'arrotondamento vale l'identità.
def quant(p, scale):
    rounded = torch.round(p * scale) / scale
    return rounded.detach() + (p - p.detach())


class Selettore(torch.nn.Module):
    def __init__(self, x):
        super().__init__()
        self.mu = x.mean(dim=0)
        self.sigma = x.std(dim=0, correction=0).clamp_min(1.)
        self.w = torch.nn.Parameter(torch.randn(D, H, device=DEVICE) * .18)
        self.b = torch.nn.Parameter(torch.full((H,), .1, device=DEVICE))
        self.v = torch.nn.Parameter(torch.randn(H, device=DEVICE) * .01)
        self.c = torch.nn.Parameter(torch.zeros((), device=DEVICE))
        self.limita()

    @torch.no_grad()
    def limita(self):
        for p in self.parameters():
            p.clamp_(-1., 1.)

    def coefficienti(self):
        w = quant(self.w / self.sigma[:, None], Q)
        b = quant(self.b - self.mu @ w, Q)
        return w, b, quant(self.v, Q), quant(self.c, Q * Q)

    def forward(self, x):
        w, b, v, c = self.coefficienti()
        return torch.relu(x @ w + b) @ v + c

    @torch.no_grad()
    def esporta(self):
        w, b, v, c = self.coefficienti()
        righe = torch.cat([b[:, None], w.T, v[:, None]], dim=1)
        return dict(righe=(righe * Q).long().tolist(), finale=int(c * Q * Q))


def impronta(model):
    return sha(json.dumps(model.esporta(), separators=(",", ":")).encode())


def addestra(area):
    ambiente = avvia()
    data = (area / "input.json").read_bytes()
    azioni = json.loads(data)
    # Le azioni della validazione non hanno etichette nel file CUDA.
    campione = [(x, y, k) for x, y, k in azioni if y is not None]
    x = torch.tensor([a for a, _, _ in campione], device=DEVICE, dtype=torch.float64)
    y = torch.tensor([b for _, b, _ in campione], device=DEVICE, dtype=torch.float64)
    peso = torch.tensor([1 / k for _, _, k in campione], device=DEVICE)
    peso /= peso.sum()
    assert x.shape == (len(campione), D) and len(campione) > 0
    model = Selettore(x)
    ott = torch.optim.Adam(model.parameters(), lr=.01, foreach=False)
    dati = dict(ambiente=ambiente, inizio=impronta(model), ingresso=sha(data),
                seed=SEED, passi=STEPS, lr=.01, lambdaL2=.00005, n=len(campione),
                ns=0, picco=0, aggiornamenti=[])
    cp = area / "passo.pt"
    passo = 0
    if cp.exists():
        stato = torch.load(cp, map_location="cpu", weights_only=True)
        for k in ["ambiente", "inizio", "ingresso", "seed", "passi", "lr", "lambdaL2", "n"]:
            assert stato["dati"][k] == dati[k]
        dati = stato["dati"]
        passo = dati["aggiornamenti"][-1]["passo"]
        model.load_state_dict(stato["rete"])
        ott.load_state_dict(stato["ott"])
        assert impronta(model) == dati["aggiornamenti"][-1]["sha256"]
    torch.cuda.reset_peak_memory_stats()
    torch.cuda.synchronize()
    start = time.perf_counter_ns()
    for i in range(passo, STEPS):
        ott.zero_grad(set_to_none=True)
        mse = ((model(x) - y).square() * peso).sum()
        loss = mse + dati["lambdaL2"] * (model.w.square().sum() + model.v.square().sum())
        loss.backward()
        ott.step()
        model.limita()
        if (i + 1) % 40 == 0:
            torch.cuda.synchronize()
            dati["ns"] += time.perf_counter_ns() - start
            assert torch.isfinite(loss) and all(p.is_cuda for p in model.parameters())
            dati["picco"] = max(dati["picco"], torch.cuda.max_memory_allocated())
            dati["aggiornamenti"].append(dict(passo=i+1, msePrima=mse.item(), sha256=impronta(model)))
            tmp = cp.with_suffix(".pt.tmp")
            torch.save(dict(rete=model.state_dict(), ott=ott.state_dict(), dati=dati), tmp)
            os.replace(tmp, cp)
            torch.cuda.synchronize()
            start = time.perf_counter_ns()
    assert dati["inizio"] != impronta(model)
    with torch.no_grad():
        tutti = torch.tensor([a for a, _, _ in azioni], device=DEVICE, dtype=torch.float64)
        raw = model(tutti) * (Q * Q)
        assert torch.equal(raw, raw.round()) and torch.max(raw.abs()) < 2**43
        valori = raw.cpu().numpy().astype("<i8").tobytes()
        dati["parita"] = dict(n=len(azioni), sha256=sha(valori), tolleranza=0)
    salva(area / "cuda.json", json.dumps(dict(dati=dati, rete=model.esporta())).encode())


if __name__ == "__main__":
    assert len(sys.argv) == 2
    addestra(Path(sys.argv[1]))
