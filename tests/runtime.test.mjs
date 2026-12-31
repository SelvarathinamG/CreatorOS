import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { mkdtempSync } from 'node:fs'
import rt from '../desktop/runtime.cjs'
const dir = mkdtempSync(tmpdir() + '/creator-'),
  id = randomUUID()
test('reject out-of-project paths', () => {
  for (const f of [
    '../file',
    'C:/x',
    '/abs',
    '.git/hooks/a',
    'a/../../x',
    'aux.c',
    'x\\y',
  ])
    assert.equal(rt.valid(f), false)
})
test('local commands, diagnostics and Git', async () => {
  let stdout = ''
  const run = (current, content, action = 'run', command = '') =>
    rt.run(
      dir,
      { current, id, files: { [current]: content }, action, command },
      (s) => (stdout += s),
    )
  await run('a.py', 'print("py-test")')
  await run('main.c', '#include <stdio.h>\nint main(){puts("c-test");}')
  await run('a.cpp', '#include <iostream>\nint main(){std::cout<<"cpp-test";}')
  await assert.rejects(run('main.c', 'invalid code'))
  await run('a.py', 'pass', 'git', 'init')
  await run('a.py', 'pass', 'git', 'status')
  await run('a.py', 'pass', 'shell', 'echo terminal-test')
  for (const text of [
    'py-test',
    'c-test',
    'cpp-test',
    'error',
    'a.py',
    'terminal-test',
  ])
    assert.ok(stdout.includes(text), text)
})
test('Java single-file compile and execution',async()=>{
 let seen=''
 await rt.run(dir,{id,action:'run',current:'Main.java',files:{'Main.java':'public class Main {public static void main(String[] args){System.out.print("java-test");}}'}},s=>seen+=s)
 assert.equal(seen,'java-test')
})
