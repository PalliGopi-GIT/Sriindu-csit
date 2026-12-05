import * as migration_20261203_163225_initial from './20261203_163225_initial';
import * as migration_20261204_173136_storage_fields from './20261204_173136_storage_fields';
import * as migration_20261204_190336_wp3_core_content from './20261204_190336_wp3_core_content';
import * as migration_20261204_192312_wp3_faculty_resource_fields from './20261204_192312_wp3_faculty_resource_fields';
import * as migration_20261204_211909_wp5_review_note from './20261204_211909_wp5_review_note';
import * as migration_20261205_203000_wp6_igris from './20261205_203000_wp6_igris';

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
    name: '20261204_192312_wp3_faculty_resource_fields',
  },
  {
    up: migration_20261204_211909_wp5_review_note.up,
    down: migration_20261204_211909_wp5_review_note.down,
    name: '20261204_211909_wp5_review_note'
  },
  {
    up: migration_20261205_203000_wp6_igris.up,
    down: migration_20261205_203000_wp6_igris.down,
    name: '20261205_203000_wp6_igris'
  },
];
