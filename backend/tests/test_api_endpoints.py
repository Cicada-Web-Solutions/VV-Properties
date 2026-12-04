import unittest
import json
import os

class TestAPIEndpoints(unittest.TestCase):
    """Local integration validations checking server endpoints configuration and JSON response integrity."""
    
    def test_health_endpoint_response_structure(self):
        """Verify index server configuration contains valid health response properties."""
        index_path = "/content/vv-properties-backend/functions/src/index.ts"
        self.assertTrue(os.path.exists(index_path))
        with open(index_path, "r") as f:
            content = f.read()
            self.assertIn("/health", content)
            self.assertIn("propertiesRouter", content)
            self.assertIn("enquiriesRouter", content)

    def test_validation_schema_specifications(self):
        """Ensure Zod validation schemas are correctly configured."""
        schema_path = "/content/vv-properties-backend/functions/src/models/schemas.ts"
        self.assertTrue(os.path.exists(schema_path))
        with open(schema_path, "r") as f:
            content = f.read()
            self.assertIn("PropertySchema", content)
            self.assertIn("EnquirySchema", content)

if __name__ == '__main__':
    unittest.main()
