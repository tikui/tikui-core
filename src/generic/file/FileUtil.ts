import fs from 'node:fs';
import { Optional } from '#generic/functional/Optional';

export const existingFile = (file: string): Optional<string> => Optional.of(file).filter(fs.existsSync);
