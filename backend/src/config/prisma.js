import { PrismaClient } from '@prisma/client';
import { observeDb } from '../utils/metrics.js';

export const prisma = new PrismaClient({ log: [{ emit: 'event', level: 'query' }] });
prisma.$on('query', ({ duration }) => observeDb(duration / 1000));
