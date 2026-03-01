"""In-memory case storage. Swap for Firestore in production."""

from __future__ import annotations
from datetime import datetime
from typing import Optional

from app.models.case import (
    Case, CaseCreate, CaseSummary,
    Entity, EntityType,
    Relationship, RelationshipType,
    TimelineEvent, Evidence,
)


class CaseService:
    def __init__(self) -> None:
        self._cases: dict[str, Case] = {}
        self._active_case_id: Optional[str] = None

    @property
    def active_case(self) -> Optional[Case]:
        if self._active_case_id:
            return self._cases.get(self._active_case_id)
        return None

    def set_active_case(self, case_id: str) -> bool:
        if case_id in self._cases:
            self._active_case_id = case_id
            return True
        return False

    def create_case(self, data: CaseCreate) -> Case:
        case = Case(title=data.title, description=data.description)
        self._cases[case.id] = case
        if self._active_case_id is None:
            self._active_case_id = case.id
        return case

    def get_case(self, case_id: str) -> Optional[Case]:
        return self._cases.get(case_id)

    def list_cases(self) -> list[CaseSummary]:
        return [
            CaseSummary(
                id=c.id,
                title=c.title,
                status=c.status,
                entity_count=len(c.entities),
                relationship_count=len(c.relationships),
                evidence_count=len(c.evidence),
                timeline_count=len(c.timeline),
                created_at=c.created_at,
            )
            for c in self._cases.values()
        ]

    def delete_case(self, case_id: str) -> bool:
        if case_id in self._cases:
            del self._cases[case_id]
            if self._active_case_id == case_id:
                self._active_case_id = None
            return True
        return False

    def _touch(self, case: Case) -> None:
        case.updated_at = datetime.utcnow()

    def add_entity(
        self,
        case_id: str,
        name: str,
        entity_type: str,
        description: str = "",
        evidence_source: str = "",
        properties: dict[str, str] | None = None,
    ) -> dict:
        case = self._cases.get(case_id)
        if not case:
            return {"status": "error", "message": f"Case {case_id} not found"}
        for e in case.entities:
            if e.name.lower() == name.lower():
                if evidence_source and evidence_source not in e.evidence_sources:
                    e.evidence_sources.append(evidence_source)
                if description and not e.description:
                    e.description = description
                self._touch(case)
                return {
                    "status": "updated",
                    "entity_id": e.id,
                    "message": f"Entity '{name}' already exists — updated.",
                }
        try:
            etype = EntityType(entity_type.lower())
        except ValueError:
            etype = EntityType.OTHER
        entity = Entity(
            name=name,
            entity_type=etype,
            description=description,
            evidence_sources=[evidence_source] if evidence_source else [],
            properties=properties or {},
        )
        case.entities.append(entity)
        self._touch(case)
        return {"status": "created", "entity_id": entity.id, "message": f"Entity '{name}' added."}

    def add_relationship(
        self,
        case_id: str,
        entity_a: str,
        entity_b: str,
        relationship_type: str,
        description: str = "",
        evidence_source: str = "",
        strength: float = 1.0,
    ) -> dict:
        case = self._cases.get(case_id)
        if not case:
            return {"status": "error", "message": f"Case {case_id} not found"}
        try:
            rtype = RelationshipType(relationship_type.lower())
        except ValueError:
            rtype = RelationshipType.OTHER
        rel = Relationship(
            source_entity=entity_a,
            target_entity=entity_b,
            relationship_type=rtype,
            description=description,
            evidence_sources=[evidence_source] if evidence_source else [],
            strength=max(0.0, min(1.0, strength)),
        )
        case.relationships.append(rel)
        self._touch(case)
        return {"status": "created", "relationship_id": rel.id, "message": f"Relationship '{entity_a} → {entity_b}' added."}

    def add_timeline_event(
        self,
        case_id: str,
        timestamp: str,
        description: str,
        entities_involved: list[str] | None = None,
        evidence_source: str = "",
        significance: str = "medium",
    ) -> dict:
        case = self._cases.get(case_id)
        if not case:
            return {"status": "error", "message": f"Case {case_id} not found"}
        event = TimelineEvent(
            timestamp=timestamp,
            description=description,
            entities_involved=entities_involved or [],
            evidence_source=evidence_source,
            significance=significance,
        )
        case.timeline.append(event)
        self._touch(case)
        return {"status": "created", "event_id": event.id, "message": f"Timeline event added: {description[:60]}"}

    def add_evidence(
        self,
        case_id: str,
        filename: str,
        mime_type: str = "",
        description: str = "",
        analysis: str = "",
        data_uri: str | None = None,
    ) -> dict:
        case = self._cases.get(case_id)
        if not case:
            return {"status": "error", "message": f"Case {case_id} not found"}
        ev = Evidence(
            filename=filename,
            mime_type=mime_type,
            description=description,
            analysis=analysis,
            data_uri=data_uri,
        )
        case.evidence.append(ev)
        self._touch(case)
        return {"status": "created", "evidence_id": ev.id, "message": f"Evidence '{filename}' added."}

    def get_case_summary_data(self, case_id: str) -> dict:
        case = self._cases.get(case_id)
        if not case:
            return {"status": "error", "message": f"Case {case_id} not found"}
        return {
            "status": "success",
            "case_id": case.id,
            "title": case.title,
            "description": case.description,
            "entity_count": len(case.entities),
            "entities": [
                {"name": e.name, "type": e.entity_type.value, "description": e.description}
                for e in case.entities
            ],
            "relationship_count": len(case.relationships),
            "relationships": [
                {
                    "source": r.source_entity,
                    "target": r.target_entity,
                    "type": r.relationship_type.value,
                    "description": r.description,
                    "strength": r.strength,
                }
                for r in case.relationships
            ],
            "timeline_event_count": len(case.timeline),
            "timeline": [
                {"timestamp": t.timestamp, "description": t.description, "significance": t.significance}
                for t in case.timeline
            ],
            "evidence_count": len(case.evidence),
            "evidence": [
                {"filename": e.filename, "description": e.description}
                for e in case.evidence
            ],
        }

    def search_case(self, case_id: str, query: str) -> dict:
        case = self._cases.get(case_id)
        if not case:
            return {"status": "error", "message": f"Case {case_id} not found"}
        q = query.lower()
        results: dict[str, list] = {"entities": [], "relationships": [], "timeline": [], "evidence": []}
        for e in case.entities:
            if q in e.name.lower() or q in e.description.lower():
                results["entities"].append({"name": e.name, "type": e.entity_type.value, "description": e.description})
        for r in case.relationships:
            if q in r.source_entity.lower() or q in r.target_entity.lower() or q in r.description.lower():
                results["relationships"].append({"source": r.source_entity, "target": r.target_entity, "type": r.relationship_type.value})
        for t in case.timeline:
            if q in t.description.lower() or q in t.timestamp.lower():
                results["timeline"].append({"timestamp": t.timestamp, "description": t.description})
        for ev in case.evidence:
            if q in ev.filename.lower() or q in ev.description.lower() or q in ev.analysis.lower():
                results["evidence"].append({"filename": ev.filename, "description": ev.description})
        return {"status": "success", "query": query, "results": results}

    def generate_report(self, case_id: str) -> str | None:
        """Generate a Markdown investigation report from case data."""
        case = self._cases.get(case_id)
        if not case:
            return None

        lines = [
            f"# PRISM Investigation Report",
            f"## Case: {case.title}",
            f"**Status:** {case.status.value.replace('_', ' ').title()}",
            f"**Created:** {case.created_at.strftime('%Y-%m-%d %H:%M UTC')}",
            f"**Last Updated:** {case.updated_at.strftime('%Y-%m-%d %H:%M UTC')}",
            "",
        ]

        if case.description:
            lines += [f"> {case.description}", ""]

        lines += [
            "---",
            "",
            "## Summary",
            f"- **{len(case.entities)}** entities identified",
            f"- **{len(case.relationships)}** relationships mapped",
            f"- **{len(case.timeline)}** timeline events reconstructed",
            f"- **{len(case.evidence)}** pieces of evidence analyzed",
            "",
        ]

        if case.entities:
            lines += ["## Entities", ""]
            by_type: dict[str, list] = {}
            for e in case.entities:
                by_type.setdefault(e.entity_type.value, []).append(e)

            for etype, ents in sorted(by_type.items()):
                lines.append(f"### {etype.title()}s")
                for e in ents:
                    desc = f" — {e.description}" if e.description else ""
                    sources = f" *(Sources: {', '.join(e.evidence_sources)})*" if e.evidence_sources else ""
                    lines.append(f"- **{e.name}**{desc}{sources}")
                lines.append("")

        if case.relationships:
            lines += ["## Relationships", ""]
            for r in case.relationships:
                conf = f" (confidence: {r.strength:.0%})" if r.strength < 1.0 else ""
                desc = f" — {r.description}" if r.description else ""
                lines.append(
                    f"- **{r.source_entity}** → *{r.relationship_type.value.replace('_', ' ')}* → **{r.target_entity}**{desc}{conf}"
                )
            lines.append("")

        if case.timeline:
            lines += ["## Timeline", ""]
            critical = [t for t in case.timeline if t.significance == "critical"]
            high = [t for t in case.timeline if t.significance == "high"]
            rest = [t for t in case.timeline if t.significance not in ("critical", "high")]

            if critical:
                lines.append("### Critical Events")
                for t in critical:
                    lines.append(f"- **[{t.timestamp}]** {t.description}")
                lines.append("")

            if high:
                lines.append("### Key Events")
                for t in high:
                    lines.append(f"- **[{t.timestamp}]** {t.description}")
                lines.append("")

            if rest:
                lines.append("### Other Events")
                for t in rest:
                    lines.append(f"- [{t.timestamp}] {t.description}")
                lines.append("")

        if case.evidence:
            lines += ["## Evidence Log", ""]
            for ev in case.evidence:
                desc = f" — {ev.description}" if ev.description else ""
                lines.append(f"- **{ev.filename}**{desc}")
            lines.append("")

        lines += [
            "---",
            f"*Report generated by PRISM Investigative Intelligence Platform*",
        ]

        return "\n".join(lines)


case_service = CaseService()
