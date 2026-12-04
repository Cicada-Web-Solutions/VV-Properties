import unittest
import os

class TestExtendedModules(unittest.TestCase): 
    """Extended diagnostic compliance assertions over all business systems."""

    def test_extended_schemas_exist_in_source(self):
        schema_path = "/content/vv-properties-backend/functions/src/models/schemas.ts"
        self.assertTrue(os.path.exists(schema_path))
        with open(schema_path, "r") as f:
            content = f.read()
            self.assertIn("CustomerSchema", content)
            self.assertIn("FollowupSchema", content)
            self.assertIn("MediaMetaSchema", content)
            self.assertIn("WebsitePageSchema", content)
            self.assertIn("SiteVisitSchema", content)

    def test_routing_integrity_on_operations_controller(self):
        ops_controller = "/content/vv-properties-backend/functions/src/controllers/operations.ts"
        self.assertTrue(os.path.exists(ops_controller))
        with open(ops_controller, "r") as f:
            content = f.read()
            self.assertIn("'/customers'", content)
            self.assertIn("'/media'", content)
            self.assertIn("'/site-visits'", content)
            self.assertIn("'/tasks'", content)
            self.assertIn("'/testimonials'", content)

if __name__ == '__main__':
    unittest.main()
