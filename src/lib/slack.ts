/**
 * Dispatches structured Slack messages via Incoming Webhook.
 */
export async function sendSlackNotification(webhookUrl: string, payload: {
  title: string;
  summary: string;
  severity: 'info' | 'warning' | 'critical';
  fields?: Array<{ label: string; value: string }>;
  ctaUrl?: string;
  ctaText?: string;
}) {
  const colorMap = {
    info: '#3b82f6',
    warning: '#f59e0b',
    critical: '#ef4444',
  };

  const blocks: any[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `⚡ FinPilot: ${payload.title}`,
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: payload.summary,
      },
    },
  ];

  if (payload.fields && payload.fields.length > 0) {
    blocks.push({
      type: 'section',
      fields: payload.fields.map((f) => ({
        type: 'mrkdwn',
        text: `*${f.label}:*\n${f.value}`,
      })),
    });
  }

  if (payload.ctaUrl) {
    blocks.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: payload.ctaText || 'Open FinPilot',
            emoji: true,
          },
          url: payload.ctaUrl,
          style: payload.severity === 'critical' ? 'danger' : 'primary',
        },
      ],
    });
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      attachments: [
        {
          color: colorMap[payload.severity] || '#3b82f6',
          blocks,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Slack Webhook Error (${response.status}): ${errorText}`);
  }

  return true;
}

/**
 * Dispatches an Interactive Block Kit approval card to Slack for 1-click remediation.
 */
export async function sendSlackRemedyApprovalCard(webhookUrl: string, remedy: {
  actionId: string;
  title: string;
  resourceId: string;
  monthlySavingsUsd: number;
  plainEnglishReason: string;
  riskTier: string;
  appUrl?: string;
}) {
  const baseUrl = remedy.appUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: '🚀 FinPilot DevOps Agent: Remedy Approval Required',
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*${remedy.title}*\n${remedy.plainEnglishReason}`,
      },
    },
    {
      type: 'section',
      fields: [
        {
          type: 'mrkdwn',
          text: `*Resource Target:*\n\`${remedy.resourceId}\``,
        },
        {
          type: 'mrkdwn',
          text: `*Net Monthly Savings:*\n*+$${remedy.monthlySavingsUsd.toFixed(2)}/mo*`,
        },
        {
          type: 'mrkdwn',
          text: `*Safety Rating:*\n\`${remedy.riskTier}\` (Zero Downtime)`,
        },
        {
          type: 'mrkdwn',
          text: `*Rollback Window:*\n72-Hour Instant Standby`,
        },
      ],
    },
    {
      type: 'actions',
      block_id: `remedy_block_${remedy.actionId}`,
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: '✅ Approve & Execute',
            emoji: true,
          },
          style: 'primary',
          value: JSON.stringify({ action: 'execute', actionId: remedy.actionId, savings: remedy.monthlySavingsUsd }),
          action_id: 'approve_remedy',
        },
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: '🔍 Review in FinPilot',
            emoji: true,
          },
          url: `${baseUrl}/autopilot`,
          action_id: 'review_remedy',
        },
      ],
    },
  ];

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      attachments: [
        {
          color: '#10b981', // Emerald green
          blocks,
        },
      ],
    }),
  });

  return response.ok;
}
