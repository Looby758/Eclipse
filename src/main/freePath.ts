import { existsSync } from 'fs'
import { join } from 'path'

/** A path in `dir` for `name` + `ext` that isn't taken yet: "name.ext", then "name (2).ext" and so on. */
export function freePath(dir: string, name: string, ext: string): string {
  let path = join(dir, name + ext)
  for (let n = 2; existsSync(path); n++) path = join(dir, `${name} (${n})${ext}`)
  return path
}
