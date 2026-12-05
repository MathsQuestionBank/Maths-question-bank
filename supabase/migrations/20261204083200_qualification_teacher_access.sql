-- Approved department teachers can read reviewed qualification questions.
-- The GCSE Mathematics retention window does not apply to these courses.
drop policy if exists "Approved department teachers read additional qualification papers" on public.exam_papers;
create policy "Approved department teachers read additional qualification papers"
on public.exam_papers for select to authenticated
using (
  public.is_approved_teacher() and (
    (exam_board='AQA' and qualification='Level 2 Further Mathematics' and tier='Untiered' and paper_code in ('1','2'))
    or (exam_board='Edexcel' and qualification='GCSE Statistics' and tier='Higher' and paper_code in ('1H','2H'))
  )
);

drop policy if exists "Approved department teachers read reviewed additional questions" on public.questions;
create policy "Approved department teachers read reviewed additional questions"
on public.questions for select to authenticated
using (
  public.is_approved_teacher()
  and shadow_paper_id is null and shadow_of_question_id is null
  and metadata->>'mapping_review_status'='teacher_approved'
  and metadata->>'image_status'='reviewed'
  and question_storage_path like 'published-qualifications/%'
  and mark_scheme_storage_path like 'published-qualifications/%'
  and exists (
    select 1 from public.exam_papers p where p.id=questions.paper_id
    and (
      (p.exam_board='AQA' and p.qualification='Level 2 Further Mathematics' and p.tier='Untiered' and p.paper_code in ('1','2'))
      or (p.exam_board='Edexcel' and p.qualification='GCSE Statistics' and p.tier='Higher' and p.paper_code in ('1H','2H'))
    )
  )
);

drop policy if exists "Approved department teachers read published qualification images" on storage.objects;
create policy "Approved department teachers read published qualification images"
on storage.objects for select to authenticated
using (
  bucket_id='exam-materials-private' and public.is_approved_teacher()
  and name like 'published-qualifications/%'
  and exists (
    select 1 from public.questions q join public.exam_papers p on p.id=q.paper_id
    where (q.question_storage_path=objects.name or q.mark_scheme_storage_path=objects.name)
      and q.shadow_paper_id is null and q.shadow_of_question_id is null
      and q.metadata->>'mapping_review_status'='teacher_approved'
      and q.metadata->>'image_status'='reviewed'
      and (
        (p.exam_board='AQA' and p.qualification='Level 2 Further Mathematics' and p.tier='Untiered' and p.paper_code in ('1','2'))
        or (p.exam_board='Edexcel' and p.qualification='GCSE Statistics' and p.tier='Higher' and p.paper_code in ('1H','2H'))
      )
  )
);
