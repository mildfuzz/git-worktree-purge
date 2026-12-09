#!/usr/bin/env node
import * as clack from '@clack/prompts';
import { purge } from './purge.js';

process.exitCode = await purge(clack, process.cwd());
