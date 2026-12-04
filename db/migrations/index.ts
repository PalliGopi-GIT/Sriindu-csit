import * as migration_20261203_163225_initial from './20261203_163225_initial';
import * as migration_20261204_173136_storage_fields from './20261204_173136_storage_fields';
import * as migration_20261204_190336_wp3_core_content from './20261204_190336_wp3_core_content';
import * as migration_20261204_192312_wp3_faculty_resource_fields from './20261204_192312_wp3_faculty_resource_fields';

export const migrations = [
  {
    up: migration_20261203_163225_initial.up,
    down: migration_20261203_163225_initial.down,
    name: '20261203_163225_initial',
  },
  {
    up: migration_20261204_173136_storage_fields.up,
    down: migration_20261204_173136_storage_fields.down,
    name: '20261204_173136_storage_fields',
  },
  {
    up: migration_20261204_190336_wp3_core_content.up,
    down: migration_20261204_190336_wp3_core_content.down,
    name: '20261204_190336_wp3_core_content',
  },
  {
    up: migration_20261204_192312_wp3_faculty_resource_fields.up,
    down: migration_20261204_192312_wp3_faculty_resource_fields.down,
    name: '20261204_192312_wp3_faculty_resource_fields'
  },
];
