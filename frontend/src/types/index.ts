export type EntityType =
  | "person"
  | "organization"
  | "location"
  | "object"
  | "event"
  | "document"
  | "financial"
  | "vehicle"
  | "communication"
  | "other";

export type RelationshipType =
  | "associated_with"
  | "employed_by"
  | "located_at"
  | "owns"
  | "communicated_with"
  | "related_to"
  | "witnessed"
  | "suspect_of"
  | "victim_of"
  | "traveled_to"
  | "purchased"
  | "transferred_to"
  | "conflicts_with"
  | "alias_of"
  | "other";

export interface Entity {
  id: string;
  name: string;
  entity_type: EntityType;
  description: string;
  evidence_sources: string[];
  properties: Record<string, string>;
  created_at: string;
}

export interface Relationship {
  id: string;
  source_entity: string;
  target_entity: string;
  relationship_type: RelationshipType;
  description: string;
  evidence_sources: string[];
  strength: number;
  created_at: string;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  description: string;
  entities_involved: string[];
  evidence_source: string;
  significance: "low" | "medium" | "high" | "critical";
  created_at: string;
}

export interface Evidence {
  id: string;
  filename: string;
  mime_type: string;
  description: string;
  analysis: string;
  data_uri?: string;
  uploaded_at: string;
}

export type CaseStatus = "open" | "in_progress" | "closed" | "cold";

export interface Case {
  id: string;
  title: string;
  description: string;
  status: CaseStatus;
  entities: Entity[];
  relationships: Relationship[];
  timeline: TimelineEvent[];
  evidence: Evidence[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CaseSummary {
  id: string;
  title: string;
  status: CaseStatus;
  entity_count: number;
  relationship_count: number;
  evidence_count: number;
  timeline_count: number;
  created_at: string;
}

export interface TranscriptEntry {
  id: string;
  role: "user" | "agent";
  text: string;
  timestamp: Date;
}

export interface GeminiModel {
  id: string;
  name: string;
  description: string;
  category: "live" | "general";
  supports_audio: boolean;
  supports_video: boolean;
  recommended: boolean;
}
