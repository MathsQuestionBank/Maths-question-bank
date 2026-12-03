-- REVIEW ONLY. Do not apply until qualification publication and access tests pass.
-- Existing GCSE Mathematics policies remain unchanged.
-- Qualification access is limited to approved department teachers. The GCSE
-- Mathematics series window is not inferred for these separate qualifications.
begin;

create policy "Approved department teachers read additional qualification papers"
on public.exam_papers for select to authenticated
using (
  (select public.is_approved_teacher())
  and (
    (exam_board = 'AQA' and qualification = 'Level 2 Further Mathematics'
      and tier = 'Untiered' and paper_code in ('1','2'))
    or
    (exam_board = 'Edexcel' and qualification = 'GCSE Statistics'
      and tier = 'Higher' and paper_code in ('1H','2H'))
  )
);

-- Only reviewed question rows become accessible. Raw source and intake objects
-- must never be referenced by a published question.
create policy "Approved department teachers read reviewed additional questions"
on public.questions for select to authenticated
using (
  (select public.is_approved_teacher())
  and shadow_paper_id is null and shadow_of_question_id is null
  and metadata->>'mapping_review_status' = 'teacher_approved'
  and metadata->>'image_status' = 'reviewed'
  and question_storage_path like 'published-qualifications/%'
  and mark_scheme_storage_path like 'published-qualifications/%'
  and exists (
    select 1 from public.exam_papers p where p.id = questions.paper_id
    and (
      (p.exam_board = 'AQA' and p.qualification = 'Level 2 Further Mathematics'
       and p.tier = 'Untiered' and p.paper_code in ('1','2'))
      or
      (p.exam_board = 'Edexcel' and p.qualification = 'GCSE Statistics'
       and p.tier = 'Higher' and p.paper_code in ('1H','2H'))
    )
  )
);

-- Existing storage SELECT policy already requires a visible question row
-- referencing the object. No new storage grant is needed.
-- Roll back by default: this is a proposal, not a deployment migration.
rollback;
