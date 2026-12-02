-- Tìm kiếm tiếng Việt không dấu: "nguyen" khớp "Nguyễn", "do" khớp "Đỗ".
CREATE EXTENSION IF NOT EXISTS unaccent;

-- unaccent() chỉ là STABLE (phụ thuộc search_path); bọc lại thành IMMUTABLE với từ điển ghi rõ schema
-- để sau này dùng được trong index biểu thức (pg_trgm) khi dữ liệu lớn.
CREATE OR REPLACE FUNCTION immutable_unaccent(text)
  RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;
