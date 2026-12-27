import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE media ADD COLUMN poster_id integer;
    ALTER TABLE media ADD COLUMN duration_seconds numeric;
    ALTER TABLE media ADD COLUMN captions_note varchar;

    ALTER TABLE media ADD CONSTRAINT media_poster_id_media_id_fk
      FOREIGN KEY (poster_id) REFERENCES public.media(id) ON DELETE set null ON UPDATE no action;
    CREATE INDEX media_poster_idx ON media USING btree (poster_id);

    CREATE TABLE gallery_albums_videos (
      _order integer NOT NULL,
      _parent_id integer NOT NULL,
      id varchar PRIMARY KEY,
      video_id integer,
      title varchar,
      caption varchar,
      "order" numeric,
      CONSTRAINT gallery_albums_videos_parent_id_fk
        FOREIGN KEY (_parent_id) REFERENCES public.gallery_albums(id) ON DELETE cascade ON UPDATE no action
    );
    CREATE TABLE _gallery_albums_v_version_videos (
      _order integer NOT NULL,
      _parent_id integer NOT NULL,
      id serial PRIMARY KEY,
      video_id integer,
      title varchar,
      caption varchar,
      "order" numeric,
      _uuid varchar,
      CONSTRAINT _gallery_albums_v_version_videos_parent_id_fk
        FOREIGN KEY (_parent_id) REFERENCES public._gallery_albums_v(id) ON DELETE cascade ON UPDATE no action
    );

    ALTER TABLE gallery_albums_videos ADD CONSTRAINT gallery_albums_videos_video_id_media_id_fk
      FOREIGN KEY (video_id) REFERENCES public.media(id) ON DELETE set null ON UPDATE no action;
    ALTER TABLE _gallery_albums_v_version_videos ADD CONSTRAINT _gallery_albums_v_version_videos_video_id_media_id_fk
      FOREIGN KEY (video_id) REFERENCES public.media(id) ON DELETE set null ON UPDATE no action;

    CREATE INDEX gallery_albums_videos_order_idx ON gallery_albums_videos USING btree (_order);
    CREATE INDEX gallery_albums_videos_parent_idx ON gallery_albums_videos USING btree (_parent_id);
    CREATE INDEX gallery_albums_videos_video_idx ON gallery_albums_videos USING btree (video_id);
    CREATE INDEX _gallery_albums_v_version_videos_order_idx ON _gallery_albums_v_version_videos USING btree (_order);
    CREATE INDEX _gallery_albums_v_version_videos_parent_idx ON _gallery_albums_v_version_videos USING btree (_parent_id);
    CREATE INDEX _gallery_albums_v_version_videos_video_idx ON _gallery_albums_v_version_videos USING btree (video_id);
  `)
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    DROP TABLE _gallery_albums_v_version_videos;
    DROP TABLE gallery_albums_videos;

    DROP INDEX media_poster_idx;
    ALTER TABLE media DROP CONSTRAINT media_poster_id_media_id_fk;

    ALTER TABLE media DROP COLUMN captions_note;
    ALTER TABLE media DROP COLUMN duration_seconds;
    ALTER TABLE media DROP COLUMN poster_id;
  `)
}
