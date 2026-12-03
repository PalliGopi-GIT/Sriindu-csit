import * as migration_20261203_163225_initial from './20261203_163225_initial';

export const migrations = [
  {
    up: migration_20261203_163225_initial.up,
    down: migration_20261203_163225_initial.down,
    name: '20261203_163225_initial'
  },
];
