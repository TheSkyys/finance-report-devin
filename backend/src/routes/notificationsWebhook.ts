import { timingSafeEqual } from 'node:crypto';
import { Router, Request, Response, NextFunction } from 'express';
import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

const router = Router();

const notificationTypes = ['monthly_limit_reached', 'monthly_limit_exceeded'] as const;
type NotificationType = (typeof notificationTypes)[number];

interface NotificationRecord {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  reference_month: string;
}

interface NotificationWebhookPayload {
  type: 'INSERT';
  table: 'notifications';
  schema: 'public';
  record: NotificationRecord;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

function isNotificationType(value: unknown): value is NotificationType {
  return notificationTypes.some((type) => type === value);
}

function isNotificationWebhookPayload(value: unknown): value is NotificationWebhookPayload {
  if (!isRecord(value) || !isRecord(value.record)) {
    return false;
  }

  const record = value.record;
  return (
    value.type === 'INSERT' &&
    value.table === 'notifications' &&
    value.schema === 'public' &&
    isUuid(record.id) &&
    isUuid(record.user_id) &&
    typeof record.title === 'string' &&
    typeof record.message === 'string' &&
    isNotificationType(record.type) &&
    typeof record.reference_month === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.reference_month)
  );
}

function matchesWebhookSecret(provided: string | undefined, expected: string): boolean {
  const providedBuffer = Buffer.from(provided ?? '', 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');

  return (
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer)
  );
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
  return value;
}

async function getRecipientEmail(userId: string): Promise<string> {
  const supabaseUrl = getRequiredEnv('SUPABASE_URL').replace(/\/+$/, '');
  const supabaseServerKey =
    process.env.SUPABASE_SECRET_KEY || getRequiredEnv('SUPABASE_SERVICE_ROLE_KEY');
  const response = await fetch(
    `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
    {
      headers: {
        apikey: supabaseServerKey,
        Authorization: `Bearer ${supabaseServerKey}`,
      },
      signal: AbortSignal.timeout(10_000),
    }
  );

  if (!response.ok) {
    throw new Error(`Supabase Auth user lookup failed with status ${response.status}`);
  }

  const user: unknown = await response.json();
  if (!isRecord(user) || typeof user.email !== 'string' || user.email.length === 0) {
    throw new Error('Supabase Auth user has no email address');
  }

  return user.email;
}

function createTransporter() {
  const port = Number(getRequiredEnv('SMTP_PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid TCP port');
  }

  const secureValue = process.env.SMTP_SECURE?.toLowerCase();
  if (secureValue && secureValue !== 'true' && secureValue !== 'false') {
    throw new Error('SMTP_SECURE must be true or false');
  }

  return nodemailer.createTransport({
    host: getRequiredEnv('SMTP_HOST'),
    port,
    secure: secureValue ? secureValue === 'true' : port === 465,
    auth: {
      user: getRequiredEnv('SMTP_USER'),
      pass: getRequiredEnv('SMTP_PASSWORD'),
    },
  });
}

router.post(
  '/notifications',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const expectedSecret = process.env.NOTIFICATION_WEBHOOK_SECRET;
    if (!expectedSecret) {
      logger.error('NOTIFICATION_WEBHOOK_SECRET is not configured');
      res.status(503).json({ success: false, message: 'Webhook is not configured' });
      return;
    }

    if (!matchesWebhookSecret(req.header('x-notification-webhook-secret'), expectedSecret)) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!isNotificationWebhookPayload(req.body)) {
      res.status(400).json({ success: false, message: 'Invalid notification webhook payload' });
      return;
    }

    const notification = req.body.record;

    try {
      const to = await getRecipientEmail(notification.user_id);
      const transporter = createTransporter();
      const subject = notification.title.replace(/[\r\n]+/g, ' ').slice(0, 200);

      await transporter.sendMail({
        from: getRequiredEnv('SMTP_FROM'),
        to,
        subject,
        text: notification.message,
      });

      logger.info(
        { notificationId: notification.id, notificationType: notification.type },
        'Notification email sent'
      );
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
