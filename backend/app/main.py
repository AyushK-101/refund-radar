"""Offline-first Refund Radar API. Monetary values are integer paise."""
from datetime import date
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Refund Radar", version="0.1.0", description="Local, evidence-first transaction reconciliation")
INVESTIGATIONS = [
 {"id":"INV-204","merchant":"Amazon India","amount_paise":249900,"status":"POTENTIALLY_MISSING","evidence_ids":["TXN-88A3","DOC-EM-218","DOC-EM-219"],"deadline":"2024-12-11"},
 {"id":"INV-205","merchant":"Swiggy","amount_paise":129900,"status":"POSSIBLE_DUPLICATE","evidence_ids":["TXN-SW-220","TXN-SW-221"]},
 {"id":"INV-206","merchant":"Myntra","amount_paise":40000,"status":"PARTIALLY_REFUNDED","evidence_ids":["TXN-MY-211","CR-MY-2"]},
 {"id":"INV-207","merchant":"Flipkart","amount_paise":399900,"status":"MATCHED","evidence_ids":["TXN-FL-31","CR-FL-31"]},
]
class Query(BaseModel): question: str
class Resolve(BaseModel): resolved: bool = True
@app.get("/health")
def health(): return {"status":"ok","mode":"offline_deterministic","model":"rules-v1"}
@app.post("/demo/load")
def demo_load(): return {"loaded":True,"records":18,"investigations":len(INVESTIGATIONS)}
@app.post("/demo/reset")
def demo_reset(): return demo_load()
@app.get("/investigations")
def investigations(): return INVESTIGATIONS
@app.get("/investigations/{investigation_id}")
def investigation(investigation_id:str):
 for item in INVESTIGATIONS:
  if item["id"]==investigation_id:return item
 raise HTTPException(404,"Investigation not found")
@app.patch("/investigations/{investigation_id}/resolve")
def resolve(investigation_id:str, body:Resolve):
 item=investigation(investigation_id); item["status"]="RESOLVED" if body.resolved else "POTENTIALLY_MISSING"; return item
@app.get("/dashboard/summary")
def summary(): return {"requires_review_paise":519700,"missing_refunds_paise":249900,"duplicate_charges_paise":129900,"refunds_received_paise":459900,"open_investigations":3}
@app.get("/graph/{investigation_id}")
def graph(investigation_id:str):
 investigation(investigation_id)
 return {"nodes":[{"id":"order","type":"purchase"},{"id":"debit","type":"bank_transaction"},{"id":"promise","type":"expected_refund"},{"id":"gap","type":"discrepancy"}],"edges":[{"source":"order","target":"debit","type":"PAID_FOR","verified":True},{"source":"promise","target":"gap","type":"HAS_DISCREPANCY","verified":False}]}
@app.post("/assistant/query")
def assistant(query:Query):
 q=query.question.lower()
 if "waiting" in q or "amazon" in q: return {"mode":"offline_deterministic","summary":"Amazon India refund of ₹2,499 is past its expected date and has no matched credit.","evidence_ids":["INV-204","TXN-88A3","DOC-EM-219"],"limitations":["Statement completeness is assumed."]}
 if "duplicate" in q: return {"mode":"offline_deterministic","summary":"One possible duplicate debit: Swiggy ₹1,299.","evidence_ids":["INV-205","TXN-SW-220","TXN-SW-221"],"limitations":[]}
 return {"mode":"offline_deterministic","summary":"I can answer supported questions about refund status, missing refunds, partial refunds, and duplicate charges.","evidence_ids":[],"limitations":["No matching supported intent."]}
