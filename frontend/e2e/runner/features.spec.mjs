import { test, expect } from 'playwright/test'
import { PGlite } from '@electric-sql/pglite'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { resolve } from 'node:path'
import registerPublic from '../public.cjs'
import registerComponents from '../components.cjs'
import registerDatabase from '../database.cjs'

const root = resolve(import.meta.dirname, '../..')
const backend = resolve(root, '../backend')
const load = createRequire(import.meta.url)
const { build, buildSync } = createRequire(resolve(backend, 'package.json'))('esbuild')
registerPublic(test, expect)
registerComponents(test, expect, buildSync, root)
registerDatabase(test, expect, { build, PGlite, backend, fs, load })
