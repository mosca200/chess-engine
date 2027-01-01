"""Prove sintetiche di AUTO-13. Nessun PGN umano necessario."""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import tempfile
import unittest

import rete as r

ROOT = Path(__file__).resolve().parents[1]
FENS = [
    "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 11 33",
    "r3k2r/8/8/8/8/8/8/R3K2R b Qk - 0 14",
    "r3k2r/8/8/8/8/8/8/R3K2R w Kq - 30 55",
    "7k/8/8/3pP3/8/8/8/K7 w - d6 0 40",
    "k7/8/8/8/3Pp3/8/8/7K b - d3 0 40",
    "7k/3Q4/8/8/8/8/8/K7 w - - 0 1",
    "8/8/8/1n2K3/8/6p1/2k5/8 b - - 47 39",
    "8/8/8/8/8/p3K3/2k5/8 w - - 0 1",
    "8/8/8/8/8/p3K3/2k4P/8 w - - 0 1",
    "3rk3/8/8/2pP4/8/8/8/3K4 w - c6 0 4",
]


def synthetic(file, positions, count, seed):
    data = r.np.zeros(count, dtype=r.ROW)
    choices = r.np.array([r.decode_fen(f) for f in positions])
    data["x"] = choices[r.np.arange(count) % len(choices)]
    data["y"] = r.np.random.default_rng(seed).integers(3, size=count)
    data["n"] = 1
    data["n"][1:3] = 2
    data["n"][-3:] = 3
    data.tofile(file)


class TestRete(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.env = r.setup(True)
        cls.params = r.PLAN.copy()
        r.PLAN.update(epoche=2, passi=8)

    @classmethod
    def tearDownClass(cls):
        r.PLAN.update(cls.params)

    def test_formula(self):
        for i in (0, 2, 4):
            self.assertEqual(r.decode_fen(FENS[i]), r.decode_fen(FENS[i+1]))
        self.assertIn(777, r.decode_fen(FENS[5]))
        self.assertNotEqual(r.decode_fen(FENS[4]), r.decode_fen(FENS[4].replace("d6", "-")))
        self.assertEqual(r.decode_fen(FENS[-1]), r.decode_fen(FENS[-1].replace("c6", "-")))
        data = r.model()
        b = r.export(data)
        self.assertEqual(r.export(r.load(b)), b)
        with self.assertRaises(ValueError):
            r.load(b[:44] + bytes([b[44] ^ 1]) + b[45:])
        with self.assertRaises(ValueError):
            r.load(b[:20])
        with self.assertRaises(ValueError):
            r.proof(r.np.array([1, 0, 1]))

    def test_metrica(self):
        with tempfile.TemporaryDirectory(dir=ROOT/"build") as directory:
            file = Path(directory) / "f.bin"
            synthetic(file, FENS, 6, 12)
            rows = r.np.fromfile(file, dtype=r.ROW)
            rows["y"] = [0, 1, 1, 2, 2, 2]
            rows.tofile(file)
            data = r.Rows(file, "cpu", lambda:False)
            self.assertEqual(data.games, 3)
            self.assertTrue(r.np.allclose(data.frequencies, [1/3]*3))
            scores = r.metrics(data, [1/3]*3, lambda:False)
            self.assertAlmostEqual(scores["perdita"], r.np.log(3))
            self.assertAlmostEqual(scores["brier"], 2/3)
            self.assertAlmostEqual(scores["ece"], 0)
            rows["n"][1] = 4
            rows.tofile(file)
            with self.assertRaises(ValueError):
                r.Rows(file, "cpu", lambda:False)

    def test_ripresa_e_aggiornamento(self):
        with tempfile.TemporaryDirectory(dir=ROOT/"build") as directory, redirect_stdout(io.StringIO()):
            path = Path(directory)
            synthetic(path/"train.bin", FENS[:4], 132017, 23091)
            synthetic(path/"val.bin", FENS[4:6], 256, 23092)
            synthetic(path/"test.bin", FENS[6:8], 512, 23093)
            synthetic(path/"self.bin", FENS[8:], 87, 23094)
            out_a, out_b = path/"a", path/"b"
            stop = r.Stop()
            checks = iter([False]*4 + [True])
            with self.assertRaises(SystemExit) as ex:
                r.learning("iniziale", path, out_a, out_a, self.env, lambda:next(checks))
            self.assertEqual(ex.exception.code, 75)
            progress = json.loads((out_a/"copertura.json").read_bytes())
            self.assertEqual(progress["posizione"], 32 * r.BATCH)
            self.assertFalse(progress["passaggioCompleto"])
            for name in ("iniziale", "aggiorna"):
                a = r.learning(name, path, out_a, out_a, self.env, stop)
                b = r.learning(name, path, out_b, out_b, self.env, stop)
                self.assertEqual(a, b)
            self.assertEqual(a["modelli"]["N"]["partenza"], a["modelli"]["H"]["partenza"])
            self.assertEqual(a["modelli"]["N"]["righe"], a["modelli"]["H"]["righe"])
            self.assertEqual(sum(a["riuso"]["N"]["esperienza"]["usiPerRiga"]), 8 * r.PLAN["propri"])
            self.assertNotEqual(a["modelli"]["N"]["sha256"], a["modelli"]["H"]["sha256"])
            predicted = r.predict(path, out_a, stop)
            self.assertEqual(predicted, r.predict(path, out_b, stop, False))
            self.assertEqual(predicted, r.predict(path, out_a, stop, True))
            (path/"sample.fen").write_text("\n".join(FENS) + "\n")
            for name in ("N0", "N", "H"):
                p = r.parity(ROOT/"build/wdl.exe", r.path_for(out_a, name), path/"sample.fen")
                self.assertEqual(p["n"], len(FENS))
            # Altro punto di partenza e altro archivio.
            synthetic(path/"train.bin", FENS[:4], 8192, 23095)
            with self.assertRaises(ValueError):
                r.learning("iniziale", path, out_a, out_a, self.env, stop)
            out_c, previous = path/"c", r.path_for(out_a, "H")
            new = r.learning("iniziale", path, out_c, out_c, self.env, stop, previous)
            self.assertEqual(new["modelli"]["N0"]["partenza"], r.sha(previous.read_bytes()))
            r.learning("aggiorna", path, out_c, out_c, self.env, stop)
            r.predict(path, out_c, stop)
            r.predict(path, out_c, stop, True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
