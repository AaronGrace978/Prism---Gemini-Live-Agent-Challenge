from __future__ import annotations
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field
import uuid


def _uid() -> str:
    return uuid.uuid4().hex[:12]


class EntityType(str, Enum):
    PERSON = "person"
    ORGANIZATION = "organization"
    LOCATION = "location"
    OBJECT = "object"
    EVENT = "event"
    DOCUMENT = "document"
    FINANCIAL = "financial"
    VEHICLE = "vehicle"
    COMMUNICATION = "communication"
    OTHER = "other"


class RelationshipType(str, Enum):
    ASSOCIATED_WITH = "associated_with"
    EMPLOYED_BY = "employed_by"
    LOCATED_AT = "located_at"
    OWNS = "owns"
    COMMUNICATED_WITH = "communicated_with"
    RELATED_TO = "related_to"
    WITNESSED = "witnessed"
    SUSPECT_OF = "suspect_of"
    VICTIM_OF = "victim_of"
    TRAVELED_TO = "traveled_to"
    PURCHASED = "purchased"
    TRANSFERRED_TO = "transferred_to"
    CONFLICTS_WITH = "conflicts_with"
    ALIAS_OF = "alias_of"
    OTHER = "other"


class Entity(BaseModel):
    id: str = Field(default_factory=_uid)
    name: str
    entity_type: EntityType
    description: str = ""
    evidence_sources: list[str] = Field(default_factory=list)
    properties: dict[str, str] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Relationship(BaseModel):
    id: str = Field(default_factory=_uid)
    source_entity: str
    target_entity: str
    relationship_type: RelationshipType
    description: str = ""
    evidence_sources: list[str] = Field(default_factory=list)
    strength: float = 1.0  # 0.0–1.0 confidence
    created_at: datetime = Field(default_factory=datetime.utcnow)


class TimelineEvent(BaseModel):
    id: str = Field(default_factory=_uid)
    timestamp: str
    description: str
    entities_involved: list[str] = Field(default_factory=list)
    evidence_source: str = ""
    significance: str = "medium"  # low / medium / high / critical
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Evidence(BaseModel):
    id: str = Field(default_factory=_uid)
    filename: str
    mime_type: str = ""
    description: str = ""
    analysis: str = ""
    data_uri: Optional[str] = None  # base64 data URI for images
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)


class CaseStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    CLOSED = "closed"
    COLD = "cold"


class Case(BaseModel):
    id: str = Field(default_factory=_uid)
    title: str
    description: str = ""
    status: CaseStatus = CaseStatus.OPEN
    entities: list[Entity] = Field(default_factory=list)
    relationships: list[Relationship] = Field(default_factory=list)
    timeline: list[TimelineEvent] = Field(default_factory=list)
    evidence: list[Evidence] = Field(default_factory=list)
    notes: str = ""
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class CaseCreate(BaseModel):
    title: str
    description: str = ""


class CaseSummary(BaseModel):
    id: str
    title: str
    status: CaseStatus
    entity_count: int
    relationship_count: int
    evidence_count: int
    timeline_count: int
    created_at: datetime
