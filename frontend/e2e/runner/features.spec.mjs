// 公開画面、画面部品、API、HTTP結合の各テストをPlaywrightに登録する。
import { test, expect } from 'playwright/test'
import { PGlite } from '@electric-sql/pglite'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { resolve } from 'node:path'
import registerPublic from '../public.cjs'
import registerComponents from '../components.cjs'
import registerDatabase from '../database.cjs'

// 起動した場所に左右されないように、このファイルを基準にアプリの位置を決める。
const root = resolve(import.meta.dirname, '../..')
const backend = resolve(root, '../backend')
const load = createRequire(import.meta.url)
// テスト用のコード生成にはバックエンドにインストールされたesbuildを使う。
const { build, buildSync } = createRequire(resolve(backend, 'package.json'))('esbuild')
registerPublic(test, expect)
registerComponents(test, expect, buildSync, root)
registerDatabase(test, expect, { build, PGlite, backend, fs, load })
