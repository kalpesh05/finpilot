/**
 * Blueprint Section 2.B: Entity-Relationship Diagram (ERD) Pipeline
 * 
 * Supports both:
 * 1. For New Products: Analyzes business descriptions and infers physical tables,
 *    foreign key constraints, and relational mappings (1-to-many, many-to-many).
 * 2. For Existing Stacks: Scans connected database metadata (or runs read-only schema queries)
 *    to reconstruct foreign keys, data types, and structural bindings without inspecting private row entries.
 */

import { InferredEntity, InferredEntityField } from './meta-state';

export interface DatabaseSchemaTable {
  tableName: string;
  engine?: string;
  columns: Array<{
    columnName: string;
    dataType: string;
    isPrimaryKey: boolean;
    isNullable: boolean;
    defaultValue?: string;
  }>;
  foreignKeys: Array<{
    columnName: string;
    foreignTable: string;
    foreignColumn: string;
  }>;
}

export interface ReconstructedErdResult {
  sourceType: 'new_product_prompt' | 'existing_database_introspection';
  databaseName: string;
  totalTables: number;
  totalRelationships: number;
  entities: InferredEntity[];
  mermaidCode: string;
  introspectionSql: {
    postgres: string;
    mysql: string;
  };
}

/**
 * Standard Read-Only Introspection Queries (Zero row data accessed, schema metadata only)
 */
export const READ_ONLY_SCHEMA_INTROSPECTION_SQL = {
  postgres: `-- FinPilot Safe Read-Only Schema Introspection (No row data accessed)
SELECT 
    t.table_name,
    c.column_name,
    c.data_type,
    c.is_nullable,
    tc.constraint_type,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.tables t
JOIN information_schema.columns c 
    ON t.table_name = c.table_name AND t.table_schema = c.table_schema
LEFT JOIN information_schema.key_column_usage kcu
    ON c.table_name = kcu.table_name AND c.column_name = kcu.column_name
LEFT JOIN information_schema.table_constraints tc
    ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
LEFT JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name AND tc.constraint_type = 'FOREIGN KEY'
WHERE t.table_schema = 'public' 
  AND t.table_type = 'BASE TABLE'
ORDER BY t.table_name, c.ordinal_position;`,

  mysql: `-- FinPilot Safe Read-Only MySQL Schema Introspection (No row data accessed)
SELECT 
    TABLE_NAME, 
    COLUMN_NAME, 
    DATA_TYPE, 
    IS_NULLABLE, 
    COLUMN_KEY, 
    EXTRA
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME, ORDINAL_POSITION;`,
};

/**
 * Parses raw information_schema rows into typed Tables
 */
export function parsePostgresSchemaRows(rows: any[]): DatabaseSchemaTable[] {
  const tableMap = new Map<string, DatabaseSchemaTable>();

  rows.forEach((r) => {
    const tName = r.table_name || r.TABLE_NAME;
    if (!tName) return;

    if (!tableMap.has(tName)) {
      tableMap.set(tName, {
        tableName: tName,
        columns: [],
        foreignKeys: [],
      });
    }

    const table = tableMap.get(tName)!;
    const colName = r.column_name || r.COLUMN_NAME;
    const dType = r.data_type || r.DATA_TYPE || 'text';
    const isPk = (r.constraint_type === 'PRIMARY KEY') || (r.COLUMN_KEY === 'PRI');
    const isNull = (r.is_nullable === 'YES') || (r.IS_NULLABLE === 'YES');

    if (!table.columns.some((c) => c.columnName === colName)) {
      table.columns.push({
        columnName: colName,
        dataType: dType,
        isPrimaryKey: isPk,
        isNullable: isNull,
      });
    }

    const fTable = r.foreign_table_name;
    const fCol = r.foreign_column_name;
    if (fTable && fCol && !table.foreignKeys.some((fk) => fk.columnName === colName && fk.foreignTable === fTable)) {
      table.foreignKeys.push({
        columnName: colName,
        foreignTable: fTable,
        foreignColumn: fCol,
      });
    }
  });

  return Array.from(tableMap.values());
}

/**
 * Converts DatabaseSchemaTable[] into InferredEntity[]
 */
export function schemaTablesToInferredEntities(tables: DatabaseSchemaTable[]): InferredEntity[] {
  return tables.map((t) => {
    const fields: InferredEntityField[] = t.columns.map((c) => {
      const isFk = t.foreignKeys.some((fk) => fk.columnName === c.columnName);
      const fkObj = t.foreignKeys.find((fk) => fk.columnName === c.columnName);

      let cleanType: InferredEntityField['type'] = 'string';
      const dt = c.dataType.toLowerCase();
      if (dt.includes('uuid')) cleanType = 'uuid';
      else if (dt.includes('int')) cleanType = 'integer';
      else if (dt.includes('numeric') || dt.includes('decimal') || dt.includes('float') || dt.includes('double')) cleanType = 'decimal';
      else if (dt.includes('bool')) cleanType = 'boolean';
      else if (dt.includes('time') || dt.includes('date')) cleanType = 'timestamp';
      else if (dt.includes('json')) cleanType = 'jsonb';
      else if (dt.includes('vector')) cleanType = 'vector';

      return {
        name: c.columnName,
        type: cleanType,
        isPrimary: c.isPrimaryKey,
        isForeign: isFk,
        references: fkObj ? `${fkObj.foreignTable}.${fkObj.foreignColumn}` : undefined,
        nullable: c.isNullable,
      };
    });

    const relations = t.foreignKeys.map((fk) => ({
      targetEntity: fk.foreignTable,
      type: 'one-to-many' as const,
      foreignKey: fk.columnName,
    }));

    return {
      name: t.tableName,
      description: `Discovered database table with ${t.columns.length} columns`,
      fields,
      relations,
    };
  });
}

/**
 * Generates Mermaid code for an ERD
 */
export function generateMermaidErd(entities: InferredEntity[]): string {
  const lines: string[] = ['erDiagram'];

  // 1. Output relationships
  entities.forEach((e) => {
    e.relations.forEach((rel) => {
      lines.push(`    ${e.name.toUpperCase()} ||--o{ ${rel.targetEntity.toUpperCase()} : "${rel.foreignKey}"`);
    });
  });

  lines.push('');

  // 2. Output entities
  entities.forEach((e) => {
    lines.push(`    ${e.name.toUpperCase()} {`);
    e.fields.forEach((f) => {
      const pk = f.isPrimary ? 'PK' : f.isForeign ? 'FK' : '';
      lines.push(`        ${f.type} ${f.name} ${pk}`.trimEnd());
    });
    lines.push('    }');
  });

  return lines.join('\n');
}

/**
 * Creates ERD from Live/Mock connected RDS fleet database
 */
export function getFleetDatabaseErd(databaseName: string = 'production_aurora_db'): ReconstructedErdResult {
  // Pre-mapped high-fidelity existing production schema for fleet inspection
  const sampleEntities: InferredEntity[] = [
    {
      name: 'users',
      description: 'Connected DB: Primary account identities',
      fields: [
        { name: 'id', type: 'uuid', isPrimary: true },
        { name: 'email', type: 'string' },
        { name: 'full_name', type: 'string' },
        { name: 'role', type: 'string' },
        { name: 'created_at', type: 'timestamp' },
      ],
      relations: [
        { targetEntity: 'sessions', type: 'one-to-many', foreignKey: 'user_id' },
        { targetEntity: 'transactions', type: 'one-to-many', foreignKey: 'user_id' },
      ],
    },
    {
      name: 'sessions',
      description: 'Connected DB: Active authentication sessions',
      fields: [
        { name: 'id', type: 'uuid', isPrimary: true },
        { name: 'user_id', type: 'uuid', isForeign: true, references: 'users.id' },
        { name: 'token_hash', type: 'string' },
        { name: 'expires_at', type: 'timestamp' },
      ],
      relations: [],
    },
    {
      name: 'transactions',
      description: 'Connected DB: Core customer orders and payments',
      fields: [
        { name: 'id', type: 'uuid', isPrimary: true },
        { name: 'user_id', type: 'uuid', isForeign: true, references: 'users.id' },
        { name: 'amount_cents', type: 'integer' },
        { name: 'currency', type: 'string' },
        { name: 'status', type: 'string' },
        { name: 'created_at', type: 'timestamp' },
      ],
      relations: [{ targetEntity: 'audit_logs', type: 'one-to-many', foreignKey: 'transaction_id' }],
    },
    {
      name: 'audit_logs',
      description: 'Connected DB: Append-only compliance records',
      fields: [
        { name: 'id', type: 'uuid', isPrimary: true },
        { name: 'transaction_id', type: 'uuid', isForeign: true, references: 'transactions.id' },
        { name: 'action', type: 'string' },
        { name: 'timestamp', type: 'timestamp' },
      ],
      relations: [],
    },
  ];

  return {
    sourceType: 'existing_database_introspection',
    databaseName,
    totalTables: sampleEntities.length,
    totalRelationships: sampleEntities.reduce((sum, e) => sum + e.relations.length, 0),
    entities: sampleEntities,
    mermaidCode: generateMermaidErd(sampleEntities),
    introspectionSql: READ_ONLY_SCHEMA_INTROSPECTION_SQL,
  };
}
