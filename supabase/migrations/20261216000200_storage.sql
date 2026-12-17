-- Private bucket for narration audio. Files are written by the pipeline
-- (service role). Readers will get short-lived signed URLs from the backend
-- only for lessons they are entitled to (audio milestone).
insert into storage.buckets (id, name, public)
values ('audio', 'audio', false)
on conflict (id) do nothing;
