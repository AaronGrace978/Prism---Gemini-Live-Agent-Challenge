"""Investigation tools exposed to the PRISM agent via ADK function calling."""

from __future__ import annotations
from app.services.case_service import case_service


def _active_case_id() -> str | None:
    c = case_service.active_case
    return c.id if c else None


def add_entity(
    name: str,
    entity_type: str,
    description: str,
    evidence_source: str = "",
) -> dict:
    """Add a discovered entity (person, place, object, organization, etc.) to the investigation knowledge graph.

    Args:
        name: Name or identifier of the entity.
        entity_type: One of: person, organization, location, object, event, document, financial, vehicle, communication, other.
        description: Brief description of the entity and why it is relevant.
        evidence_source: Which piece of evidence led to this discovery.

    Returns:
        Status dict with entity_id.
    """
    cid = _active_case_id()
    if not cid:
        return {"status": "error", "message": "No active case. Create or select a case first."}
    return case_service.add_entity(cid, name, entity_type, description, evidence_source)


def add_relationship(
    entity_a: str,
    entity_b: str,
    relationship_type: str,
    description: str,
    strength: float = 1.0,
    evidence_source: str = "",
) -> dict:
    """Record a relationship between two entities in the knowledge graph.

    Args:
        entity_a: Name of the first entity (source).
        entity_b: Name of the second entity (target).
        relationship_type: One of: associated_with, employed_by, located_at, owns, communicated_with, related_to, witnessed, suspect_of, victim_of, traveled_to, purchased, transferred_to, conflicts_with, alias_of, other.
        description: Explanation of how these entities are connected.
        strength: Confidence level from 0.0 (speculative) to 1.0 (confirmed). Use 0.3-0.5 for tentative, 0.7-1.0 for strong evidence.
        evidence_source: Which piece of evidence supports this relationship.

    Returns:
        Status dict with relationship_id.
    """
    cid = _active_case_id()
    if not cid:
        return {"status": "error", "message": "No active case."}
    return case_service.add_relationship(cid, entity_a, entity_b, relationship_type, description, evidence_source, strength)


def add_timeline_event(
    timestamp: str,
    description: str,
    entities_involved: list[str] | None = None,
    evidence_source: str = "",
    significance: str = "medium",
) -> dict:
    """Add a chronological event to the investigation timeline.

    Args:
        timestamp: When the event occurred (e.g. "2025-03-15 14:30", "March 2025", "Unknown — before the robbery").
        description: What happened.
        entities_involved: Names of entities involved in this event.
        evidence_source: Which piece of evidence documents this event.
        significance: One of: low, medium, high, critical.

    Returns:
        Status dict with event_id.
    """
    cid = _active_case_id()
    if not cid:
        return {"status": "error", "message": "No active case."}
    return case_service.add_timeline_event(
        cid, timestamp, description, entities_involved or [], evidence_source, significance,
    )


def get_case_summary() -> dict:
    """Retrieve the full summary of the active case — all entities, relationships, timeline events, and evidence.

    Returns:
        Dict containing case data.
    """
    cid = _active_case_id()
    if not cid:
        return {"status": "error", "message": "No active case."}
    return case_service.get_case_summary_data(cid)


def search_case_data(query: str) -> dict:
    """Search through all case data (entities, relationships, timeline, evidence) for a keyword or phrase.

    Args:
        query: The search term.

    Returns:
        Dict with matching results across all case dimensions.
    """
    cid = _active_case_id()
    if not cid:
        return {"status": "error", "message": "No active case."}
    return case_service.search_case(cid, query)
