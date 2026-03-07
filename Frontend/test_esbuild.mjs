import * as esbuild from 'esbuild';
import { readdirSync, statSync, readFileSync } from 'fs';
import { join } from 'path';

async function test() {
  const walk = (dir) => {
    let results = [];
    const list = readdirSync(dir);
    list.forEach((file) => {
      file = join(dir, file);
      const stat = statSync(file);
      if (stat && stat.isDirectory()) {
        results = results.concat(walk(file));
      } else if (file.endsWith('.jsx')) {
        results.push(file);
      }
    });
    return results;
  };

  const files = walk('src');
  for (let f of files) {
    try {
      await esbuild.transform(readFileSync(f, 'utf8'), { loader: 'jsx' });
    } catch(e) {
      console.log('ESBUILD PARSE ERROR IN:', f);
      console.log(e);
      process.exit(1);
    }
  }
  console.log('Done scanning all files successfully!');
}

test();
