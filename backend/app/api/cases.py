from fastapi import APIRouter, HTTPException
from app.models.case import CaseCreate, Case, CaseSummary
from app.services.case_service import case_service

router = APIRouter(prefix="/api/cases", tags=["cases"])


@router.get("/", response_model=list[CaseSummary])
async def list_cases():
    return case_service.list_cases()


@router.post("/", response_model=Case)
async def create_case(data: CaseCreate):
    return case_service.create_case(data)


@router.get("/active")
async def get_active_case():
    case = case_service.active_case
    if not case:
        raise HTTPException(404, "No active case")
    return case


@router.post("/{case_id}/activate")
async def activate_case(case_id: str):
    if not case_service.set_active_case(case_id):
        raise HTTPException(404, "Case not found")
    return {"status": "ok", "active_case_id": case_id}


@router.get("/{case_id}", response_model=Case)
async def get_case(case_id: str):
    case = case_service.get_case(case_id)
    if not case:
        raise HTTPException(404, "Case not found")
    return case


@router.delete("/{case_id}")
async def delete_case(case_id: str):
    if not case_service.delete_case(case_id):
        raise HTTPException(404, "Case not found")
    return {"status": "deleted"}


@router.post("/{case_id}/evidence")
async def add_evidence(case_id: str, filename: str, description: str = "", mime_type: str = ""):
    result = case_service.add_evidence(case_id, filename, mime_type, description)
    if result["status"] == "error":
        raise HTTPException(404, result["message"])
    return result


@router.get("/{case_id}/report")
async def get_report(case_id: str):
    report = case_service.generate_report(case_id)
    if report is None:
        raise HTTPException(404, "Case not found")
    return {"report": report}
