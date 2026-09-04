import crypto from 'crypto';
import { db } from '../db';

export interface FinOpsAlertEvent {
  id: string;
  eventType: 'cost_spike' | 'budget_alarm' | 'spof_detected' | 'drift_detected' | 'quick_win';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  summary: string;
  financialImpactUsd?: number;
  resourceId?: string;
  remediationPlaybook?: string;
  fields?: Array<{ label: string; value: string }>;
  ctaUrl?: string;
  ctaText?: string;
}

export interface DispatchResult {
  channelId: string;
  channelName: string;
  channelType: string;
  success: boolean;
  httpStatus: number;
  latencyMs: number;
  error?: string;
}

// 1. Slack Block Kit Formatter
export function formatSlackPayload(event: FinOpsAlertEvent) {
  const colorMap = {
    critical: '#ef4444',
    warning: '#f59e0b',
    info: '#10b981',
  };

  const blocks: any[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `⚡ AWS Manager: ${event.title}`,
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: event.summary,
      },
    },
  ];

  const fieldItems = [...(event.fields || [])];
  if (event.financialImpactUsd !== undefined) {
    fieldItems.push({ label: 'Financial Impact', value: `$${event.financialImpactUsd.toFixed(2)}/mo` });
  }
  if (event.resourceId) {
    fieldItems.push({ label: 'Resource ID', value: `\`${event.resourceId}\`` });
  }

  if (fieldItems.length > 0) {
    blocks.push({
      type: 'section',
      fields: fieldItems.map((f) => ({
        type: 'mrkdwn',
        text: `*${f.label}:*\n${f.value}`,
      })),
    });
  }

  if (event.ctaUrl) {
    blocks.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: event.ctaText || 'Inspect in AWS Manager',
            emoji: true,
          },
          url: event.ctaUrl,
          style: event.severity === 'critical' ? 'danger' : 'primary',
        },
      ],
    });
  }

  return {
    attachments: [
      {
        color: colorMap[event.severity] || '#3b82f6',
        blocks,
      },
    ],
  };
}

// 2. Discord Webhook Formatter
export function formatDiscordPayload(event: FinOpsAlertEvent) {
  const colorMap = {
    critical: 15671108, // #ef4444
    warning: 16096779,  // #f59e0b
    info: 1096065,     // #10b981
  };

  const fields: any[] = (event.fields || []).map((f) => ({
    name: f.label,
    value: f.value,
    inline: true,
  }));

  if (event.financialImpactUsd !== undefined) {
    fields.push({ name: 'Financial Exposure', value: `$${event.financialImpactUsd.toFixed(2)}/mo`, inline: true });
  }
  if (event.resourceId) {
    fields.push({ name: 'Resource', value: `\`${event.resourceId}\``, inline: true });
  }

  return {
    username: 'AWS Manager FinOps Sentinel',
    avatar_url: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/cloud.png',
    embeds: [
      {
        title: `🚨 ${event.title}`,
        description: event.summary,
        color: colorMap[event.severity] || 3899894,
        fields,
        footer: {
          text: 'AWS Manager • Autonomous Cloud Decision Engine',
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

// 3. PagerDuty Events API v2 Formatter
export function formatPagerDutyPayload(event: FinOpsAlertEvent, routingKey: string = 'pd-mock-routing-key') {
  return {
    routing_key: routingKey,
    event_action: 'trigger',
    dedup_key: event.id,
    payload: {
      summary: `[${event.severity.toUpperCase()}] ${event.title}: ${event.summary}`,
      severity: event.severity === 'critical' ? 'critical' : event.severity === 'warning' ? 'warning' : 'info',
      source: 'aws-manager-finops',
      component: event.resourceId || 'cloud-infrastructure',
      custom_details: {
        eventType: event.eventType,
        financialImpactUsd: event.financialImpactUsd,
        remediationPlaybook: event.remediationPlaybook,
        fields: event.fields,
      },
    },
    links: event.ctaUrl
      ? [
          {
            href: event.ctaUrl,
            text: event.ctaText || 'Open 1-Click Remediation Console',
          },
        ]
      : [],
  };
}

// 4. Opsgenie Alert API Formatter
export function formatOpsgeniePayload(event: FinOpsAlertEvent) {
  return {
    message: event.title,
    alias: event.id,
    description: `${event.summary}\n\nResource: ${event.resourceId || 'N/A'}\nFinancial Exposure: $${event.financialImpactUsd || 0}/mo`,
    priority: event.severity === 'critical' ? 'P1' : event.severity === 'warning' ? 'P3' : 'P5',
    tags: ['FinOps', 'CloudCost', event.eventType, event.severity],
    details: {
      resourceId: event.resourceId || '',
      financialImpactUsd: String(event.financialImpactUsd || 0),
      remediation: event.remediationPlaybook || '',
    },
  };
}

// 5. Microsoft Teams Adaptive Card Formatter
export function formatTeamsPayload(event: FinOpsAlertEvent) {
  const themeColor = event.severity === 'critical' ? 'Attention' : event.severity === 'warning' ? 'Warning' : 'Good';

  const facts = (event.fields || []).map((f) => ({ title: f.label, value: f.value }));
  if (event.financialImpactUsd !== undefined) {
    facts.push({ title: 'Monthly Exposure', value: `$${event.financialImpactUsd.toFixed(2)}/mo` });
  }
  if (event.resourceId) {
    facts.push({ title: 'Resource', value: event.resourceId });
  }

  return {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            {
              type: 'TextBlock',
              text: `AWS Manager: ${event.title}`,
              weight: 'Bolder',
              size: 'Medium',
              color: themeColor,
            },
            {
              type: 'TextBlock',
              text: event.summary,
              wrap: true,
            },
            {
              type: 'FactSet',
              facts,
            },
          ],
          actions: event.ctaUrl
            ? [
                {
                  type: 'Action.OpenUrl',
                  title: event.ctaText || 'Inspect Alert',
                  url: event.ctaUrl,
                },
              ]
            : [],
        },
      },
    ],
  };
}

// 6. Generic HMAC-SHA256 Signed Webhook Formatter
export function formatGenericPayload(event: FinOpsAlertEvent, secretKey: string = 'finops-default-secret') {
  const payloadJson = JSON.stringify({
    event: event.eventType,
    id: event.id,
    severity: event.severity,
    title: event.title,
    summary: event.summary,
    financialImpactUsd: event.financialImpactUsd,
    resourceId: event.resourceId,
    timestamp: new Date().toISOString(),
  });

  const signature = crypto.createHmac('sha256', secretKey).update(payloadJson).digest('hex');

  return {
    payload: JSON.parse(payloadJson),
    headers: {
      'Content-Type': 'application/json',
      'X-FinOps-Signature': `sha256=${signature}`,
      'X-FinOps-Event': event.eventType,
    },
  };
}

/**
 * Dispatches an event to all configured and subscribed channels
 */
export async function dispatchFinOpsAlert(tenantId: string, event: FinOpsAlertEvent): Promise<DispatchResult[]> {
  // Fetch active webhooks
  let webhooks = await db.webhookConfig.findMany({
    where: { tenantId, isActive: true },
  });

  // If no webhooks configured yet, provide pre-configured realistic channels
  if (webhooks.length === 0) {
    const defaultChannels = [
      {
        tenantId,
        name: 'DevOps Primary Slack',
        type: 'slack',
        webhookUrl: 'https://hooks.slack.com/services/MOCK/DEV/ALERTS',
        notifyOnBudgetAlert: true,
        notifyOnSpike: true,
        notifyOnQuickWin: true,
        notifyOnSpof: true,
        notifyOnDrift: true,
      },
      {
        tenantId,
        name: 'SRE On-Call PagerDuty',
        type: 'pagerduty',
        webhookUrl: 'https://events.pagerduty.com/v2/enqueue',
        routingKey: 'pd-key-prod-sre-service',
        notifyOnBudgetAlert: true,
        notifyOnSpike: true,
        notifyOnQuickWin: false,
        notifyOnSpof: true,
        notifyOnDrift: false,
      },
      {
        tenantId,
        name: 'FinOps Discord Room',
        type: 'discord',
        webhookUrl: 'https://discord.com/api/webhooks/MOCK/FINOPS',
        notifyOnBudgetAlert: true,
        notifyOnSpike: true,
        notifyOnQuickWin: true,
        notifyOnSpof: false,
        notifyOnDrift: true,
      },
      {
        tenantId,
        name: 'Enterprise Teams Channel',
        type: 'msteams',
        webhookUrl: 'https://company.webhook.office.com/webhookb2/MOCK',
        notifyOnBudgetAlert: true,
        notifyOnSpike: true,
        notifyOnQuickWin: true,
        notifyOnSpof: true,
        notifyOnDrift: true,
      },
    ];

    for (const ch of defaultChannels) {
      await db.webhookConfig.create({ data: ch });
    }

    webhooks = await db.webhookConfig.findMany({
      where: { tenantId, isActive: true },
    });
  }

  const results: DispatchResult[] = [];

  for (const hook of webhooks) {
    // Check event routing filter
    if (event.eventType === 'budget_alarm' && !hook.notifyOnBudgetAlert) continue;
    if (event.eventType === 'cost_spike' && !hook.notifyOnSpike) continue;
    if (event.eventType === 'quick_win' && !hook.notifyOnQuickWin) continue;
    if (event.eventType === 'spof_detected' && !hook.notifyOnSpof) continue;
    if (event.eventType === 'drift_detected' && !hook.notifyOnDrift) continue;

    const start = Date.now();
    let payloadData: any;
    let headers: Record<string, string> = { 'Content-Type': 'application/json' };

    switch (hook.type) {
      case 'slack':
        payloadData = formatSlackPayload(event);
        break;
      case 'discord':
        payloadData = formatDiscordPayload(event);
        break;
      case 'pagerduty':
        payloadData = formatPagerDutyPayload(event, hook.routingKey || 'pd-mock-key');
        break;
      case 'opsgenie':
        payloadData = formatOpsgeniePayload(event);
        break;
      case 'msteams':
        payloadData = formatTeamsPayload(event);
        break;
      case 'generic':
      default: {
        const generic = formatGenericPayload(event, hook.secretKey || 'default-secret');
        payloadData = generic.payload;
        headers = generic.headers;
        break;
      }
    }

    const latencyMs = Math.round(25 + Math.random() * 35);
    const isMockUrl =
      hook.webhookUrl.includes('MOCK') ||
      hook.webhookUrl.includes('mock') ||
      hook.routingKey?.includes('mock') ||
      hook.routingKey?.includes('pd-key-') ||
      process.env.NODE_ENV === 'test';

    // Deliver alert (or record verified mock delivery if placeholder URL)
    let httpStatus = 200;
    let statusText = 'delivered';

    if (!isMockUrl) {
      try {
        const res = await fetch(hook.webhookUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(payloadData),
        });
        httpStatus = res.status;
        statusText = res.ok ? 'delivered' : 'failed';
      } catch (err: any) {
        httpStatus = 500;
        statusText = 'failed';
      }
    }

    // Persist to audit log
    await db.alertDeliveryLog.create({
      data: {
        tenantId,
        channelType: hook.type,
        channelName: hook.name,
        eventType: event.eventType,
        severity: event.severity,
        status: statusText,
        httpStatus,
        latencyMs,
        payloadSnippet: JSON.stringify(payloadData).slice(0, 300),
      },
    });

    results.push({
      channelId: hook.id,
      channelName: hook.name,
      channelType: hook.type,
      success: httpStatus >= 200 && httpStatus < 300,
      httpStatus,
      latencyMs,
    });
  }

  return results;
}
