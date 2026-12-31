import {
  GENERATED_KEYS_PATH,
  sortMessageFiles,
  syncI18nTypes,
  validateMessages,
} from './i18n-loader.mjs';

const args = process.argv.slice(2);
const flags = new Set(args);

function printUsage(stream = process.stderr) {
  stream.write('Usage: node scripts/i18n.mjs [--sort] [--types] [--check]\n');
}

if (flags.has('--help') || flags.has('-h')) {
  printUsage(process.stdout);
  process.exit(0);
}

const knownFlags = new Set(['--sort', '--types', '--check']);
const unknown = args.filter((arg) => !knownFlags.has(arg));
if (args.length === 0 || unknown.length > 0) {
  if (unknown.length > 0) {
    process.stderr.write(`[i18n] Unknown argument(s): ${unknown.join(', ')}\n`);
  }
  printUsage(process.stderr);
  process.exit(1);
}

if (flags.has('--sort')) {
  const { totalFiles, updatedFiles } = sortMessageFiles();
  if (updatedFiles.length > 0) {
    console.log(
      `[i18n] Sorted ${updatedFiles.length} of ${totalFiles} message file(s): ${updatedFiles.join(', ')}`,
    );
  } else {
    console.log(`[i18n] All ${totalFiles} message file(s) already sorted.`);
  }
}

if (flags.has('--types')) {
  const { keyCount, updated } = syncI18nTypes();
  console.log(
    `[i18n] ${updated ? 'Updated' : 'Up-to-date'} ${GENERATED_KEYS_PATH} (${keyCount} keys).`,
  );
}

if (flags.has('--check')) {
  const result = validateMessages();
  if (!result.ok) {
    process.stderr.write(
      `[i18n] Validation failed (${result.errors.length} issue${result.errors.length === 1 ? '' : 's'}):\n`,
    );
    for (const error of result.errors) {
      process.stderr.write(`  - ${error}\n`);
    }
    process.exit(1);
  }
  console.log(`[i18n] OK: ${result.fileCount} message files, ${result.keyCount} keys validated.`);
}
