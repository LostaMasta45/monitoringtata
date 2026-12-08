-- Keep database date values compatible with the API's four-digit ISO dates.
alter table public.projects add constraint projects_business_date_bounds check (
  po_date between date '0001-01-01' and date '9998-12-31'
  and deadline_date between date '0001-01-01' and date '9998-12-31'
  and (bap_date is null or bap_date between date '0001-01-01' and date '9998-12-31')
  and (invoice_date is null or invoice_date between date '0001-01-01' and date '9998-12-31')
  and (paid_date is null or paid_date between date '0001-01-01' and date '9998-12-31')
);
