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
        text: `⚡ AWS Manager: ${payload.title}`,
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
            text: payload.ctaText || 'Open AWS Manager',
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
