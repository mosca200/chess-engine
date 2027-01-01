"""AUTO-07. Una coppia di reti gemelle per seme, sulla sola partizione di studio."""
import errno
import importlib.util
import json
import os
from pathlib import Path
import signal
import sys
import time

signal.signal(signal.SIGINT, signal.SIG_IGN)
modulo = Path(__file__).resolve().parents[1] / "auto01" / "rete.py"
spec = importlib.util.spec_from_file_location("formato", modulo)
fmt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fmt)
torch, np = fmt.torch, fmt.np


def esempi(righe):
    x = np.zeros((2 * len(righe), fmt.N), dtype=np.float32)
    y = np.zeros((2 * len(righe), 3), dtype=np.float32)
    for i, coppia in enumerate(righe):
        assert len(coppia) == 2
        for j, (fen, c, cp) in enumerate(coppia):
            k = 2 * i + j
            # Solo gli indici del singolo figlio entrano nella rete.
            x[k, list(fmt.indici(fen))] = 1
            turno = fen.split()[1]
            assert turno in ("w", "b") and abs(cp) < 28001
            # La statica è bianca, cp è già dal lato della radice.
            y[k] = c, cp, 1 if turno == "b" else -1
        assert y[2 * i, 2] == y[2 * i + 1, 2]
    assert np.isfinite(y).all() and set(y[:, 2]) == {-1, 1}
    return tuple(torch.from_numpy(a).to(fmt.DEVICE) for a in (x, y))


def obiettivi(delta, y):
    c, cp, segno = y.unbind(dim=1)
    errore = torch.sigmoid(segno * (c + delta) / 180) - torch.sigmoid(cp / 180)
    a, b = errore.reshape(-1, 2).unbind(dim=1)
    return dict(P=((a - b) / 2).square(), V=(a.square() + b.square()) / 2,
                comune=((a + b) / 2).square(), deriva=(delta / 96).square().reshape(-1, 2).mean(dim=1))


def scambia(x):
    return x.reshape(-1, 2, x.shape[-1]).flip(1).reshape_as(x)


@torch.no_grad()
def verifica(rete, x, y):
    delta = rete(x)
    inversa = rete(scambia(x))
    assert torch.equal(inversa.reshape(-1, 2), delta.reshape(-1, 2).flip(1))
    a, b = obiettivi(delta, y), obiettivi(inversa, scambia(y))
    assert all(torch.equal(v, b[k]) for k, v in a.items())
    scarto = (a["V"] - a["P"] - a["comune"]).abs().max().item()
    assert scarto < 3e-7
    return dict(**{k: v.mean().item() for k, v in a.items()}, identita=scarto,
                scambi=len(x) // 2, correzioni=fmt.sha(delta.cpu().numpy().astype("<i2").tobytes()))


def salva(path, contenuto):
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("wb") as stream:
        if isinstance(contenuto, bytes):
            stream.write(contenuto)
        else:
            torch.save(contenuto, stream)
        stream.flush()
        os.fsync(stream.fileno())
    for i in range(8):
        try:
            os.replace(tmp, path)
            return
        except OSError as e:
            if i == 7 or e.errno not in (errno.EACCES, errno.EBUSY, errno.EPERM):
                raise
            time.sleep(min(.25, .01 * 2**i))


def addestra(area, stop, nome, seme, ingresso, ambiente, x, y):
    # Ogni variante riparte da C. Stessa inizializzazione di AUTO-05.
    torch.manual_seed(seme)
    rete = fmt.Rete()
    with torch.no_grad():
        rete.w[:, 1::2] = rete.w[:, ::2].clone()
        assert rete(x).count_nonzero().item() == 0
        grezzi = b"".join(w.cpu().numpy().astype("<f4").tobytes() for w in rete.parameters())
    base = rete.export()
    iniziale = area / "iniziale.bin"
    if not iniziale.exists():
        salva(iniziale, base)
    assert iniziale.read_bytes() == base
    cartella = area / nome
    cartella.mkdir(exist_ok=True)
    config = dict(nome=nome, ambiente=ambiente, ingresso=ingresso, partenza=fmt.sha(base),
                  inizialeFloat32=fmt.sha(grezzi), n=len(x) // 2, seme=seme, passi=120,
                  lr=0.001, regolarizzazione=0.03, scala=180)
    ott = torch.optim.Adam(rete.parameters(), lr=config["lr"], foreach=False)
    dati = dict(**config, aggiornamenti=[], picco=0, ns=0, prima=verifica(rete, x, y))
    checkpoint = cartella / "passo.pt"
    inizio = 0
    if checkpoint.exists():
        stato = torch.load(checkpoint, weights_only=True, map_location="cpu")
        dati = stato["dati"]
        assert all(dati[k] == v for k, v in config.items())
        rete.load_state_dict(stato["rete"])
        ott.load_state_dict(stato["ott"])
        ultimo = dati["aggiornamenti"][-1]
        inizio = ultimo["passo"]
        assert 0 < inizio <= 120 and inizio == 40 * len(dati["aggiornamenti"])
        assert ultimo["sha256"] == fmt.sha(rete.export())

    torch.cuda.reset_peak_memory_stats()
    torch.cuda.synchronize()
    tempo = time.perf_counter_ns()
    for passo in range(inizio + 1, config["passi"] + 1):
        ott.zero_grad(set_to_none=True)
        parti = obiettivi(rete(x), y)
        perdita = (parti[nome] + config["regolarizzazione"] * parti["deriva"]).mean()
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
            salva(checkpoint, dict(rete=rete.state_dict(), ott=ott.state_dict(), dati=dati))
            if stop.exists():
                return
            torch.cuda.synchronize()
            tempo = time.perf_counter_ns()

    binary = rete.export()
    dati["sha256"] = fmt.sha(binary)
    dati["dopo"] = verifica(rete, x, y)
    salva(cartella / "rete.bin", binary)
    salva(cartella / "cuda.json", fmt.json_out(dati))


def principale(area, stop):
    ambiente = fmt.setup()
    ingresso = (area / "ingresso.json").read_bytes()
    dati = json.loads(ingresso)
    x, y = esempi(dati["righe"])
    for nome in ("P", "V"):
        if stop.exists():
            return
        if not (area / nome / "cuda.json").exists():
            addestra(area, stop, nome, dati["seme"], fmt.sha(ingresso), ambiente, x, y)


if __name__ == "__main__":
    assert len(sys.argv) == 3
    principale(Path(sys.argv[1]), Path(sys.argv[2]))
