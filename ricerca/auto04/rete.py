"""AUTO-04. Un solo adattamento della valutazione per proposta."""
import importlib.util
import json
import os
from pathlib import Path
import signal
import sys
import time

# Il processo padre traduce l'interruzione in una richiesta di salvataggio.
signal.signal(signal.SIGINT, signal.SIG_IGN)
modulo = Path(__file__).resolve().parents[1] / "auto01" / "rete.py"
spec = importlib.util.spec_from_file_location("formato", modulo)
fmt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fmt)
torch, np = fmt.torch, fmt.np


def esempi(righe):
    x = np.zeros((len(righe), fmt.N), dtype=np.float32)
    y = np.zeros((len(righe), 3), dtype=np.float32)
    for i, (fen, c, obiettivo, peso) in enumerate(righe):
        x[i, list(fmt.indici(fen))] = 1
        y[i] = c, obiettivo, peso
    assert np.isfinite(y).all() and (y[:, 1] >= 0).all() and (y[:, 1] <= 1).all()
    assert (y[:, 2] >= 0).all() and 0 < y[:, 2].sum() < np.inf
    return (torch.from_numpy(a).to(fmt.DEVICE) for a in (x, y))


def addestra(area, stop):
    ambiente = fmt.setup()
    ingresso = (area / "ingresso.json").read_bytes()
    dati = json.loads(ingresso)
    torch.manual_seed(dati["seme"])
    genitore = (area / "genitore.bin").read_bytes() if dati["genitore"] else None
    if genitore:
        assert fmt.sha(genitore) == dati["genitore"]
    rete = fmt.Rete(genitore)
    if genitore is None:
        # Quattro coppie inizialmente identiche con uscite opposte.
        # La prima correzione è zero per qualunque posizione.
        with torch.no_grad():
            rete.w[:, 1::2] = rete.w[:, ::2].clone()
    partenza = fmt.sha(rete.export())
    if genitore:
        assert partenza == dati["genitore"]
    x, y = esempi(dati["righe"])
    c, obiettivo, pesi = y.unbind(dim=1)
    pesi = pesi / pesi.sum()
    with torch.no_grad():
        iniziale = rete(x)
        assert genitore is not None or not iniziale.count_nonzero().item()

    config = dict(ambiente=ambiente, ingresso=fmt.sha(ingresso), partenza=partenza,
                  genitore=dati["genitore"], n=len(x), seme=dati["seme"], passi=320,
                  lr=0.0015, regolarizzazione=0.02, scala=180)
    ott = torch.optim.Adam(rete.parameters(), lr=config["lr"], foreach=False)
    dati = dict(**config, aggiornamenti=[], picco=0, ns=0)
    checkpoint = area / "passo.pt"
    inizio = 0
    if checkpoint.exists():
        stato = torch.load(checkpoint, weights_only=True, map_location="cpu")
        dati = stato["dati"]
        assert all(dati[k] == v for k, v in config.items())
        rete.load_state_dict(stato["rete"])
        ott.load_state_dict(stato["ott"])
        ultimo = dati["aggiornamenti"][-1]
        inizio = ultimo["passo"]
        assert 0 < inizio <= config["passi"] and inizio == 40 * len(dati["aggiornamenti"])
        assert ultimo["sha256"] == fmt.sha(rete.export())

    torch.cuda.reset_peak_memory_stats()
    torch.cuda.synchronize()
    tempo = time.perf_counter_ns()
    for passo in range(inizio + 1, config["passi"] + 1):
        ott.zero_grad(set_to_none=True)
        delta = rete(x)
        entropia = torch.nn.functional.binary_cross_entropy_with_logits(
            (c + delta) / config["scala"], obiettivo, reduction="none")
        deriva = ((delta - iniziale) / 96).square()
        perdita = (pesi * (entropia + config["regolarizzazione"] * deriva)).sum()
        perdita.backward()
        ott.step()
        rete.bounds()
        if passo % 40 == 0:
            torch.cuda.synchronize()
            dati["ns"] += time.perf_counter_ns() - tempo
            assert torch.isfinite(perdita) and rete.w.is_cuda and rete.v.is_cuda
            dati["picco"] = max(dati["picco"], torch.cuda.max_memory_allocated())
            dati["aggiornamenti"].append(dict(passo=passo, perdita=perdita.item(),
                                              sha256=fmt.sha(rete.export())))
            tmp = area / "passo.pt.tmp"
            with tmp.open("wb") as stream:
                torch.save(dict(rete=rete.state_dict(), ott=ott.state_dict(), dati=dati), stream)
                stream.flush()
                os.fsync(stream.fileno())
            os.replace(tmp, checkpoint)
            if stop.exists():
                return
            torch.cuda.synchronize()
            tempo = time.perf_counter_ns()

    with torch.no_grad():
        finale = rete(x)
        assert torch.isfinite(finale).all()
        correzioni = finale.cpu().numpy().astype("<i2").tobytes()
    binary = rete.export()
    dati["sha256"] = fmt.sha(binary)
    dati["correzioni"] = fmt.sha(correzioni)
    fmt.salva(area / "rete.bin", binary)
    fmt.salva(area / "cuda.json", fmt.json_out(dati))


if __name__ == "__main__":
    assert len(sys.argv) == 3
    addestra(Path(sys.argv[1]), Path(sys.argv[2]))
