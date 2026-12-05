import unittest
import json
import os

class TestFirestoreRules(unittest.TestCase):
    """Rules local validation checking syntax structure and existence."""
    def setUp(self):
        self.rules_path = "/content/vv-properties-backend/firestore.rules"
        self.storage_rules_path = "/content/vv-properties-backend/storage.rules"
        self.indexes_path = "/content/vv-properties-backend/firestore.indexes.json"

    def test_rules_files_exist(self):
        self.assertTrue(os.path.exists(self.rules_path))
        self.assertTrue(os.path.exists(self.storage_rules_path))
        self.assertTrue(os.path.exists(self.indexes_path))

    def test_firestore_rules_have_rbac_logic(self):
        with open(self.rules_path, 'r') as f:
            content = f.read()
            self.assertIn("isAdmin()", content)
            self.assertIn("isAgent()", content)
            self.assertIn("getUserRole()", content)

    def test_indexes_is_valid_json(self):
        with open(self.indexes_path, 'r') as f:
            data = json.load(f)
            self.assertIn("indexes", data)

if __name__ == '__main__':
    unittest.main()
