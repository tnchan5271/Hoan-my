import csv
import unittest
from pathlib import Path


MATRIX_PATH = (
    Path(__file__).resolve().parents[1]
    / "docs"
    / "TD-02-R0-Evidence-Matrix.csv"
)
VALID_STATUSES = {"A", "B", "C", "D", "U"}


class R0MatrixTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        with MATRIX_PATH.open(encoding="utf-8", newline="") as handle:
            cls.rows = list(csv.DictReader(handle))

    def test_matrix_contains_all_22_r0_items(self) -> None:
        self.assertEqual(
            [row["id"] for row in self.rows],
            [f"R0-{index:02d}" for index in range(1, 23)],
        )

    def test_statuses_are_valid(self) -> None:
        for row in self.rows:
            self.assertIn(row["status"], VALID_STATUSES, row["id"])

    def test_feasible_status_requires_evidence(self) -> None:
        for row in self.rows:
            if row["status"] != "U":
                self.assertTrue(
                    row["evidence_ref"].strip(),
                    f"{row['id']} must reference evidence",
                )

    def test_evidence_refs_are_traceable(self) -> None:
        prefixes = ("TD_GAME_API_RESEARCH.zip:", "tu-tien-bang-0.3.7d.zip:", "docs/")
        for row in self.rows:
            for ref in row["evidence_ref"].split(";"):
                self.assertTrue(
                    ref.startswith(prefixes),
                    f"{row['id']} has untraceable evidence ref: {ref}",
                )
                if ref.startswith("docs/"):
                    evidence_path = MATRIX_PATH.parents[1] / ref.split("#", 1)[0]
                    self.assertTrue(evidence_path.is_file(), f"Missing evidence file: {ref}")

    def test_no_a_status_before_real_save_verification(self) -> None:
        for row in self.rows:
            self.assertNotEqual(row["status"], "A", row["id"])


if __name__ == "__main__":
    unittest.main()
