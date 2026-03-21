export type EntityId = string;

export type JsonObject = Record<string, unknown>;

export type Timestamped = {
  createdAt: Date;
  updatedAt: Date;
};
