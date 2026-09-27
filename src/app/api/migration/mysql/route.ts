import { NextRequest, NextResponse } from 'next/server';
import { generateMySQLMigrationBlueprint } from '@/lib/migration/mysql-migration-engine';
import { MySQLMigrationRequest } from '@/lib/migration/types';

export async function GET(req: NextRequest) {
  try {
    const defaultRequest: MySQLMigrationRequest = {
      sourceType: 'rds_mysql',
      targetType: 'gcp_cloud_sql',
      mysqlVersion: '8.0',
      databaseSizeGb: 120,
      averageWriteRateMbPerSec: 2.5,
      databaseName: 'production_main',
      sourceHost: 'rds-prod-master.c7abcdef.us-east-1.rds.amazonaws.com',
      targetHost: 'cloudsql-replica.internal.gcp.net',
    };

    const blueprint = generateMySQLMigrationBlueprint(defaultRequest);

    return NextResponse.json({
      success: true,
      blueprint,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Internal error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const request: MySQLMigrationRequest = {
      sourceType: body.sourceType || 'rds_mysql',
      targetType: body.targetType || 'gcp_cloud_sql',
      mysqlVersion: body.mysqlVersion || '8.0',
      databaseSizeGb: Number(body.databaseSizeGb) || 50,
      averageWriteRateMbPerSec: Number(body.averageWriteRateMbPerSec) || 1.0,
      databaseName: body.databaseName || 'production_db',
      sourceHost: body.sourceHost || 'rds-mysql.us-east-1.rds.amazonaws.com',
      targetHost: body.targetHost || 'target-mysql.internal',
    };

    const blueprint = generateMySQLMigrationBlueprint(request);

    return NextResponse.json({
      success: true,
      blueprint,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate MySQL migration blueprint' },
      { status: 500 }
    );
  }
}
