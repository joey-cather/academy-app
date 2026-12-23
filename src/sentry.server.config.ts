import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from './shared/lib/sentryOptions';

Sentry.init(sentryOptions);
