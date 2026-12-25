from fastapi.testclient import TestClient
from app.main import app
client=TestClient(app)
def test_health(): assert client.get('/health').json()['mode']=='offline_deterministic'
def test_summary_arithmetic(): assert client.get('/dashboard/summary').json()['requires_review_paise']==519700
def test_cited_answer(): assert 'INV-204' in client.post('/assistant/query',json={'question':'Which refunds am I waiting for?'}).json()['evidence_ids']
