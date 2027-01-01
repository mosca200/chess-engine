"""AUTO-13. Ottimizzazione e controllo di modelli WDL. Nessun input di ricerca."""
import argparse
from hashlib import sha256
import io
import json
from os import environ, fsync, replace
from pathlib import Path
import platform
import signal
import struct
import subprocess
import sys
from time import monotonic

START = monotonic()
environ["CUBLAS_WORKSPACE_CONFIG"] = ":4096:8"
import numpy as np
import torch
from torch import nn

DIM, HIDDEN, CLASSES, BATCH = 782, 32, 3, 4096
MAGIC = {False: b"ANDWDL01", True: b"ANDLIN01"}
ROW = np.dtype([("x", "<u2", (38,)), ("y", "u1"), ("zero", "u1"), ("n", "<u2")])
assert ROW.itemsize == 80
PLAN = dict(schema="andrea.auto13.rete", versione=1, dimensioni=[DIM, HIDDEN, CLASSES],
            classi=["W", "D", "L"], attivazione="ReLU", perdita="entropia incrociata in nat",
            peso="inverso delle righe di partita, media unitaria per fonte",
            ottimizzatore="AdamW", betas=[0.9, 0.999], eps=1e-8, decadimento=0.01,
            lotto=BATCH, lr=0.003, epoche=6, selezione="prima epoca a minima perdita di validazione",
            semi=dict(N0=23011, L=23012, ordine=23031, umani=23051, esperienza=23052),
            passi=128, propri=512, lrAggiornamento=0.00035, fasce=10,
            dispositivo="cuda:0", deterministico=True, tf32=False)
GPU = PLAN["dispositivo"]


def check(ok, msg="Dati incoerenti"):
    if not ok:
        raise ValueError(msg)


def sha(b):
    return sha256(b).hexdigest()


def js(data):
    return (json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode()


def save(file, data, frozen=False):
    if frozen and file.exists():
        check(file.read_bytes() == data, "File già presente e diverso: " + file.name)
        return
    file.parent.mkdir(parents=True, exist_ok=True)
    tmp = file.with_suffix(file.suffix + ".tmp")
    with tmp.open("wb") as stream:
        stream.write(data)
        stream.flush()
        fsync(stream.fileno())
    replace(tmp, file)


def setup(training):
    torch.use_deterministic_algorithms(True)
    torch.set_num_threads(1)
    torch.backends.cuda.matmul.allow_tf32 = False
    torch.backends.cudnn.allow_tf32 = False
    if not training:
        return
    check(torch.cuda.is_available(), "CUDA richiesta per addestrare")
    return dict(python=platform.python_version(), numpy=np.__version__, torch=str(torch.__version__),
                cuda=torch.version.cuda, gpu=torch.cuda.get_device_name(0))


class Stop:
    def __init__(self, path=None, ms=None):
        self.path = path
        self.limit = None if ms is None else START + ms / 1000
        self.abort = False

    def request(self, *_):
        self.abort = True

    def __call__(self):
        return self.abort or (self.path is not None and self.path.exists()) or (
            self.limit is not None and monotonic() >= self.limit)


def fnv64(b):
    h = 14695981039346656037
    for v in b:
        h = (h ^ v) * 1099511628211 & 0xFFFFFFFFFFFFFFFF
    return h


def model(linear=False):
    return nn.Sequential(nn.Linear(DIM, CLASSES)) if linear else nn.Sequential(
        nn.Linear(DIM, HIDDEN), nn.ReLU(), nn.Linear(HIDDEN, CLASSES))


def header(linear):
    return struct.pack("<8sIII", MAGIC[linear], DIM, 0 if linear else HIDDEN, CLASSES)


@torch.no_grad()
def export(net):
    b = header(len(net) == 1)
    for t in net.parameters():
        x = t.cpu().numpy()
        check(np.isfinite(x).all(), "Pesi non finiti")
        b += x.T.astype("<f4").tobytes()
    return b + struct.pack("<Q", fnv64(b))


@torch.no_grad()
def load(b, linear=False):
    prefix = header(linear)
    check(b.startswith(prefix) and b[-8:] == struct.pack("<Q", fnv64(b[:-8])),
          "Intestazione o impronta binaria errata")
    net = model(linear)
    offset = len(prefix)
    for t in net.parameters():
        shape = t.T.shape if t.ndim == 2 else t.shape
        x = np.frombuffer(b, dtype="<f4", count=t.numel(), offset=offset).copy().reshape(shape)
        t.copy_(torch.from_numpy(x.T))
        offset += 4 * x.size
    check(offset + 8 == len(b) and export(net) == b)
    return net


def legal_ep(ids, ep_file):
    # Le FEN possono riportare la casa di passaggio anche senza una presa legale.
    # Qui il tratto è già bianco, la casa di arrivo è sulla sesta traversa.
    board = {(i % 8, i % 64 // 8): "PNBRQKpnbrqk"[i//64] for i in ids if i < 768}
    target, captured = (ep_file, 5), (ep_file, 4)
    if board.get(captured) != "p" or target in board:
        return False
    king = next(sq for sq, piece in board.items() if piece == "K")

    def attacked(b):
        x, y = king
        for (u, v), p in b.items():
            if p.isupper():
                continue
            dx, dy = u-x, v-y
            if (p == "p" and abs(dx) == dy == 1 or
                    p == "n" and sorted((abs(dx), abs(dy))) == [1, 2] or
                    p == "k" and max(abs(dx), abs(dy)) == 1):
                return True
            if p in "brq":
                diagonal = p != "r" and abs(dx) == abs(dy)
                straight = p != "b" and dx*dy == 0
                if diagonal or straight:
                    n = max(abs(dx), abs(dy))
                    if all((x+i*(dx//n), y+i*(dy//n)) not in b for i in range(1, n)):
                        return True
        return False

    for source in ((ep_file-1, 4), (ep_file+1, 4)):
        if board.get(source) == "P":
            trial = board.copy()
            del trial[source], trial[captured]
            trial[target] = "P"
            if not attacked(trial):
                return True
    return False


def decode_fen(fen):
    board, side, castle, ep, _, _ = fen.split()
    check(side in ("w", "b") and len(board.split("/")) == 8)
    ids = [768]
    for r, line in enumerate(board.split("/")):
        x = 0
        for p in line:
            if p.isdigit():
                x += int(p)
            else:
                sq = 8 * (7 - r) + x
                if side == "b":
                    p, sq = p.swapcase(), sq ^ 56
                ids.append(64 * "PNBRQKpnbrqk".index(p) + sq)
                x += 1
        check(x == 8)
    if castle != "-":
        ids.extend(770 + "KQkq".index(c) for c in (castle if side == "w" else castle.swapcase()))
    if ep != "-":
        check(ep[1] == ("6" if side == "w" else "3"))
        file = "abcdefgh".index(ep[0])
        if legal_ep(ids, file):
            ids.append(774 + file)
    check(len(set(ids)) == len(ids) <= 38)
    return sorted(ids) + [DIM] * (38 - len(ids))


def expand(x):
    # L'ultima colonna assorbe tutto il padding e non entra nel modello.
    return torch.zeros((len(x), DIM + 1), device=x.device).scatter_(1, x.long(), 1.)[:, :DIM]


@torch.no_grad()
def parity(exe, path, positions):
    b = path.read_bytes()
    net = load(b)
    rows = positions.read_text(encoding="utf-8-sig").splitlines()
    check(len(rows) > 0)
    x = torch.tensor([decode_fen(s) for s in rows], dtype=torch.long)
    p = net(expand(x)).softmax(1).numpy().astype("f8")
    ans = subprocess.run([str(exe.resolve()), "--wdl", str(path.resolve()), "--predict"],
                         input="\n".join(rows) + "\n", text=True, capture_output=True, check=True)
    a = np.array([line.split() for line in ans.stdout.splitlines()], dtype="f8")
    check(a.shape == (len(rows), 4) and np.isfinite(a).all())
    check((a[:, :3] >= 0).all() and np.abs(a[:, :3].sum(1)-1).max() < 1e-5)
    score = 1000 * (p[:, 0] - p[:, 2])
    score = np.sign(score) * np.floor(np.abs(score) + 0.5)
    check((a[:, 3] == a[:, 3].astype(int)).all())
    err = float(np.abs(p - a[:, :3]).max())
    delta = int(np.abs(score - a[:, 3]).max())
    check(err <= 1e-5 and delta <= 1, "Divergenza fra PyTorch e C++")
    return dict(schema="andrea.auto13.parita", versione=1, sha256=sha(b), motore=sha(exe.read_bytes()),
                posizioni=sha(positions.read_bytes()), n=len(rows), erroreMassimo=err, scartoPunteggio=delta,
                tolleranza=1e-5, tolleranzaPunti=1)


class Rows:
    def __init__(self, path, device, stop):
        x = np.memmap(path, dtype=ROW, mode="r")
        self.n = len(x)
        check(0 < self.n < 2**31)
        # Ogni riga porta la cardinalità dell'intero gruppo.
        total = 0
        h = sha256()
        for start in range(0, self.n, 131072):
            if stop():
                raise SystemExit(75)
            y = x[start:start+131072]
            h.update(y)
            ids = y["x"]
            check((y["n"] > 0).all() and (y["zero"] == 0).all() and (y["y"] < CLASSES).all())
            check((ids <= DIM).all() and ((ids[:, 1:] > ids[:, :-1]) | (ids[:, 1:] == DIM)).all())
            check((ids == 768).any(1).all() and not (ids == 769).any())
            total += float(np.reciprocal(y["n"].astype("f8")).sum())
        self.games = round(total)
        check(abs(total - self.games) < 1e-5 and self.games > 0)
        counts = x["n"].astype("i4")
        # Una corsa di cardinalità costante deve contenere partite intere.
        gaps = np.flatnonzero(np.diff(counts)) + 1
        runs = np.diff(np.r_[0, gaps, self.n])
        lengths = counts[np.r_[0, gaps]]
        check((runs % lengths == 0).all() and int((runs // lengths).sum()) == self.games)
        del gaps, runs, lengths
        self.info = dict(sha256=h.hexdigest(), righe=self.n, partite=self.games,
                         etichette=np.bincount(x["y"], minlength=CLASSES).tolist())
        self.frequencies = np.bincount(x["y"], weights=1.0/counts, minlength=CLASSES) / self.games
        self.x = torch.from_numpy(x["x"].astype("i4")).to(device)
        self.y = torch.from_numpy(x["y"].astype("i8")).to(device)
        self.w = torch.from_numpy((self.n / self.games / counts).astype("f4" if device == GPU else "f8")).to(device)

    def get(self, idx):
        return self.x[idx], self.y[idx], self.w[idx]


def order(n, seed):
    return np.random.Generator(np.random.PCG64(seed)).permutation(n)


def sha_order(ids):
    return sha(ids.astype("<u4").tobytes())


def proof(ids):
    seen = np.zeros(len(ids), dtype=bool)
    seen[ids] = True
    check(seen.all())
    return dict(sha256Ordine=sha_order(ids), righeDistinte=len(ids))


def stream(rows, n, seed):
    rng = np.random.Generator(np.random.PCG64(seed))
    idx = np.empty(n, dtype="i8")
    for start in range(0, n, rows):
        idx[start:start+rows] = rng.permutation(rows)[:n-start]
    return idx


def reuse(idx, rows, individual=False):
    uses = np.bincount(idx, minlength=rows)
    values, freq = np.unique(uses, return_counts=True)
    stats = dict(righe=rows, estrazioni=len(idx), distinte=int((uses > 0).sum()),
                 sha256Ordine=sha_order(idx), usi={str(k): int(n) for k, n in zip(values, freq)})
    if individual:
        stats["usiPerRiga"] = uses.tolist()
    return stats


def mixture(n, m):
    steps, own = PLAN["passi"], PLAN["propri"]
    size = BATCH * steps
    all_human = stream(n, size, PLAN["semi"]["umani"]).reshape(steps, BATCH)
    shared = all_human[:, :-own].copy()
    new = stream(m, steps * own, PLAN["semi"]["esperienza"]).reshape(steps, own)
    indices = {"N": (shared, new), "H": (all_human, None)}
    report = dict(N=dict(umani=reuse(shared.ravel(), n), esperienza=reuse(new.ravel(), m, True)),
                  H=dict(umani=reuse(all_human.ravel(), n)))
    return indices, report


@torch.no_grad()
def validation(net, data):
    total = torch.zeros((), dtype=torch.float64, device=GPU)
    for i in range(0, data.n, BATCH):
        x, y, w = data.get(slice(i, i+BATCH))
        loss = nn.functional.cross_entropy(net(expand(x)), y, reduction="none")
        total += (loss * w).double().sum()
    return total.item() / data.n


def train(name, data, val, initial, ident, area, stop, extra=None, indices=None):
    update = indices is not None
    epochs = 1 if update else PLAN["epoche"]
    lr = PLAN["lrAggiornamento"] if update else PLAN["lr"]
    if initial is None:
        torch.manual_seed(PLAN["semi"][name])
        net = model(name == "L")
    else:
        net = load(initial)
    before = sha(export(net))
    net.to(GPU)
    opt = torch.optim.AdamW(net.parameters(), lr=lr, betas=PLAN["betas"], eps=PLAN["eps"],
                            weight_decay=PLAN["decadimento"], foreach=False, fused=False)
    resume = area / (name + ".pt")
    key = sha(js([ident, name, before]))
    trace, pos, best = [], 0, None
    if resume.exists():
        state = torch.load(resume, map_location="cpu", weights_only=True)
        check(state["key"] == key, "Checkpoint non compatibile")
        net.load_state_dict(state["model"])
        opt.load_state_dict(state["opt"])
        trace, pos, best = state["trace"], state["pos"], state["best"]
    length = BATCH * PLAN["passi"] if update else data.n

    def snapshot():
        buffer = io.BytesIO()
        torch.save(dict(key=key, model=net.state_dict(), opt=opt.state_dict(),
                        trace=trace, pos=pos, best=best), buffer)
        save(resume, buffer.getvalue())
        # Il cursore è l'indice dell'esempio successivo nella permutazione dell'epoca.
        progress = dict(modello=name, chiave=key, epocheComplete=len(trace), epochePreviste=epochs,
                        posizione=pos, righeEpoca=length, righeElaborate=length*len(trace) + pos,
                        passaggioCompleto=len(trace) >= 1)
        if update:
            progress["passi"] = progress["righeElaborate"] // BATCH
        save(area / "copertura.json", js(progress))

    while len(trace) < epochs:
        epoch = len(trace) + 1
        if update:
            part = [torch.as_tensor(z, device=GPU) for z in indices if z is not None]
            info = {}
        else:
            seed = PLAN["semi"]["ordine"] + epoch
            idx = order(length, seed)
            info = dict(seme=seed, **proof(idx))
            perm = torch.as_tensor(idx, device=GPU)
        while pos < length:
            if pos % (32*BATCH) == 0 and stop():
                snapshot()
                raise SystemExit(75)
            if update:
                step = pos // BATCH
                x, y, w = data.get(part[0][step])
                if name == "N":
                    own = extra.get(part[1][step])
                    x, y, w = (torch.cat((a, b)) for a, b in zip((x, y, w), own))
                check(len(x) == BATCH)
            else:
                x, y, w = data.get(perm[pos:pos+BATCH])
            opt.zero_grad(set_to_none=True)
            losses = nn.functional.cross_entropy(net(expand(x)), y, reduction="none")
            # Anche l'ultimo lotto parziale mantiene lo stesso peso per esempio.
            loss = (losses * w).sum() / BATCH
            loss.backward()
            opt.step()
            pos += len(x)
            if pos % (256*BATCH) == 0 and pos < length:
                snapshot()
        check(pos == length)
        score = validation(net, val)
        check(np.isfinite(score))
        candidate = export(net)
        trace.append(dict(epoca=epoch, perditaVal=score, righe=length, lotti=(length+BATCH-1)//BATCH,
                          sha256=sha(candidate), **info))
        if best is None or score < best["perditaVal"]:
            best = dict(epoca=epoch, perditaVal=score, pesi=candidate)
        pos = 0
        snapshot()
        print(name, "epoca", epoch, "righe", length, "perdita val", score, flush=True)
        if stop():
            raise SystemExit(75)
    weights = best["pesi"]
    report = dict(partenza=before, sha256=sha(weights), epoca=best["epoca"],
                  perditaVal=best["perditaVal"], lotti=sum(r["lotti"] for r in trace),
                  righe=sum(r["righe"] for r in trace), cronologia=trace)
    return weights, report


def path_for(out, name):
    return out / "modelli" / (name + (".bin" if name == "L" else ".wdl"))


def frozen(out, name, phase):
    b = path_for(out, name).read_bytes()
    check(phase["modelli"][name]["sha256"] == sha(b), "Modello diverso " + name)
    return b


def phase_info(phase, out):
    info = json.loads((out / (phase + ".json")).read_bytes())
    check(info["fase"] == phase and info["piano"] == PLAN)
    return info


def learning(phase, inputs, area, out, env, stop, base=None):
    names = ["N0", "L"] if phase == "iniziale" else ["N", "H"]
    check(base is None or phase == "iniziale")
    data = Rows(inputs / "train.bin", GPU, stop)
    val = Rows(inputs / "val.bin", GPU, stop)
    report = dict(schema="andrea.auto13.addestramento", versione=1, fase=phase, piano=PLAN,
                  ambiente=env, train=data.info, val=val.info, modelli={})
    extra, idx = None, {}
    if phase == "iniziale":
        report["frequenze"] = data.frequencies.tolist()
        report["origine"] = "casuale" if base is None else "modello fornito"
        initial = None if base is None else base.read_bytes()
    else:
        first = phase_info("iniziale", out)
        for k in ("train", "val", "ambiente"):
            check(report[k] == first[k], "Dati o ambiente diversi al secondo ciclo")
        initial = frozen(out, "N0", first)
        extra = Rows(inputs / "self.bin", GPU, stop)
        report["esperienza"] = extra.info
        idx, report["riuso"] = mixture(data.n, extra.n)
    ident = sha(js(report))
    for name in names:
        b, m = train(name, data, val, None if name == "L" else initial, ident, area, stop, extra, idx.get(name))
        report["modelli"][name] = m
        save(path_for(out, name), b, True)
    save(out / (phase + ".json"), js(report), True)
    return report


@torch.no_grad()
def metrics(data, net, stop):
    # Le predizioni sono calcolate sulla CPU dai byte effettivamente esportati.
    # Il bersaglio e la lunghezza della partita entrano solo nelle statistiche.
    chunks = []
    for i in range(0, data.n, BATCH):
        if stop():
            raise SystemExit(75)
        x, y, w = data.get(slice(i, i+BATCH))
        if isinstance(net, list):
            logp = np.broadcast_to(np.log(net), (len(x), CLASSES))
        else:
            logp = net(expand(x)).double().log_softmax(1).numpy()
        chunks.append(logp)
    logs = np.concatenate(chunks)
    check(np.isfinite(logs).all())
    p = np.exp(logs)
    w, y = data.w.numpy(), data.y.numpy()
    truth = np.eye(CLASSES)[y]
    pred = p.argmax(axis=1)
    samples = np.arange(data.n)
    loss = -np.average(logs[samples, y], weights=w)
    brier = np.average(((p-truth)**2).sum(axis=1), weights=w)
    accuracy = np.average(pred == y, weights=w)

    def ece(prob, actual):
        bins = PLAN["fasce"]
        b = np.minimum((bins*prob).astype(int), bins-1)
        tab = []
        weighted = lambda a: np.bincount(b, weights=w*a, minlength=bins)
        total, predicted, observed = weighted(1), weighted(prob), weighted(actual)
        count = np.bincount(b, minlength=bins)
        for i in range(bins):
            tab.append(dict(fascia=i, righe=int(count[i]), frazione=float(total[i] / total.sum()),
                            stimata=float(predicted[i] / total[i]) if total[i] else None,
                            osservata=float(observed[i] / total[i]) if total[i] else None))
        return float(np.abs(predicted-observed).sum() / w.sum()), tab

    top, rows = ece(p[samples, pred], pred == y)
    by_class, tables = zip(*(ece(p[:, c], truth[:, c]) for c in range(CLASSES)))
    return dict(perdita=float(loss), brier=float(brier), accuratezza=float(accuracy), ece=top,
                eceClasse=list(by_class), fasce=rows, fasceClasse=dict(zip(PLAN["classi"], tables)))


def predict(inputs, out, stop, verify=False):
    first = phase_info("iniziale", out)
    update = phase_info("aggiorna", out)
    for k in ("train", "val", "ambiente"):
        check(first[k] == update[k])
    for name in ("N", "H"):
        check(update["modelli"][name]["partenza"] == first["modelli"]["N0"]["sha256"])
    if verify:
        for name, info in (("train", first["train"]), ("val", first["val"]),
                           ("self", update["esperienza"])):
            actual = Rows(inputs / (name + ".bin"), "cpu", stop)
            check(actual.info == info)
            if name == "train":
                check(actual.frequencies.tolist() == first["frequenze"])
            del actual
        n = first["train"]["righe"]
        check(mixture(n, update["esperienza"]["righe"])[1] == update["riuso"])
        for e in range(1, PLAN["epoche"]+1):
            evidence = proof(order(n, PLAN["semi"]["ordine"] + e))
            for net in first["modelli"].values():
                row = net["cronologia"][e-1]
                check(row["righe"] == n and all(row[k] == v for k, v in evidence.items()))
                best = min(net["cronologia"], key=lambda z: z["perditaVal"])
                check(best["sha256"] == net["sha256"] and best["epoca"] == net["epoca"])
    data = Rows(inputs / "test.bin", "cpu", stop)
    report = dict(schema="andrea.auto13.previsione", versione=1, test=data.info, modelli={})
    check(all(f > 0 for f in first["frequenze"]), "Base di frequenze incompleta")
    report["modelli"]["base"] = metrics(data, first["frequenze"], stop)
    for name in ("L", "N0", "N", "H"):
        blob = frozen(out, name, first if name in ("N0", "L") else update)
        report["modelli"][name] = dict(sha256=sha(blob), **metrics(data, load(blob, name == "L"), stop))
    target = out / "previsione.json"
    if verify:
        check(target.read_bytes() == js(report), "Previsione non riprodotta")
    else:
        save(target, js(report), True)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--piano", action="store_true")
    sub = parser.add_subparsers(dest="phase")
    parity_parser = sub.add_parser("parita")
    parity_parser.add_argument("--fen", type=Path, required=True)
    parity_parser.add_argument("--exe", type=Path, default=Path("build/wdl.exe"))
    parity_parser.add_argument("model", type=Path)
    for phase in ("iniziale", "aggiorna", "test", "verifica"):
        p = sub.add_parser(phase)
        p.add_argument("inputs", type=Path)
        p.add_argument("area", type=Path)
        p.add_argument("out", type=Path)
        p.add_argument("--stop", type=Path)
        p.add_argument("--ms", type=int)
        p.add_argument("--offline", action="store_true", help="Le fasi usano sempre e soltanto file locali")
        if phase == "iniziale":
            p.add_argument("--base", type=Path)
    args = parser.parse_args()
    if args.piano:
        sys.stdout.buffer.write(js(PLAN))
        return
    check(args.phase is not None, "Specificare una fase")
    training = args.phase in ("iniziale", "aggiorna")
    env = setup(training)
    if args.phase == "parita":
        sys.stdout.buffer.write(js(parity(args.exe, args.model, args.fen)))
        return
    stop = Stop(args.stop, args.ms)
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, stop.request)
    if stop():
        raise SystemExit(75)
    if training:
        report = learning(args.phase, args.inputs, args.area, args.out, env, stop, getattr(args, "base", None))
    else:
        report = predict(args.inputs, args.out, stop, args.phase == "verifica")
    print(args.phase, sha(js(report)), flush=True)


if __name__ == "__main__":
    main()
