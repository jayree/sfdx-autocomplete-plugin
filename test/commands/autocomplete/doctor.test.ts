/*
 * Copyright 2026, jayree
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Config } from '@oclif/core';
import { expect } from 'chai';

// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);

import Doctor from '../../../src/commands/autocmplt/doctor.js';

class TestDoctor extends Doctor {
  public rows: Array<{ name: string; value: string }> = [];
  public override table(options: unknown): void {
    this.rows = (options as { data: Array<{ name: string; value: string }> }).data;
  }
}

describe('Doctor', () => {
  const originalHome = process.env.HOME;
  const config = new Config({ root: resolve(__dirname, '../../../package.json') });
  let home: string;

  const shimmed = async (): Promise<string | undefined> => {
    const cmd = new TestDoctor(['zsh'], config);
    await cmd.run();
    return cmd.rows.map((row) => Object.values(row)).find(([name]) => name.includes('.zshrc'))?.[1];
  };

  before(async () => {
    await config.load();
  });

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'doctor-'));
    process.env.HOME = home;
  });

  afterEach(() => {
    process.env.HOME = originalHome;
    rmSync(home, { recursive: true, force: true });
  });

  it('reports a missing shim when the shell profile does not exist', async () => {
    expect(await shimmed()).to.equal('missing');
  });

  it('finds the shim in an existing shell profile', async () => {
    writeFileSync(join(home, '.zshrc'), 'SF_AC_ZSH_SETUP_PATH=x');
    expect(await shimmed()).to.equal('present');
  });
});
