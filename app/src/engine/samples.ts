import type { DatasetFormat } from './csvEngine';

export interface SampleDataset {
  id: string;
  labelEn: string;
  labelZh: string;
  filename: string;
  format: DatasetFormat;
  content: string;
}

/**
 * Synthetic sample datasets with valid-checksum dummy cards & IDs for instant demo.
 * None of this represents real people or real credentials.
 */
export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'saas_billing',
    labelEn: 'SaaS Billing CSV',
    labelZh: 'SaaS 客户账单 CSV',
    filename: 'saas-billing-sample.csv',
    format: 'csv',
    content: `customer_id,full_name,email,phone,card_number,plan,mrr_usd,notes
CUS-1001,  Alice Rivera  ,ALICE.RIVERA@acme-demo.test,+1 (415) 555-0142,4242 4242 4242 4242,Pro,49,"Renewal confirmed, cc alice.rivera@acme-demo.test"
CUS-1002,Bob Chen,bob.chen@northstar-demo.test,+1-212-555-0198,5555 5555 5555 4444,Team,149,Requested invoice
CUS-1001,  Alice Rivera  ,ALICE.RIVERA@acme-demo.test,+1 (415) 555-0142,4242 4242 4242 4242,Pro,49,"Renewal confirmed, cc alice.rivera@acme-demo.test"
CUS-1003,Carol Patel,carol.p@example.org,415-555-0176,4111 1111 1111 1111,Starter,19,Upgrading next month
CUS-1004,David Kim,dkim@horizon-demo.test,+1 650 555 0110,4242 4242 4242 4242,Pro,49,"Same corporate card as CUS-1001"
,,,,,,,
CUS-1005,Elena Novak,elena.n@studio-demo.test,+44 20 7946 0958,4012 8888 8888 1881,Team,149,EU GDPR export`,
  },
  {
    id: 'server_logs',
    labelEn: 'API & Debug Logs',
    labelZh: '服务器与 API 日志',
    filename: 'prod-debug-sample.log',
    format: 'text',
    content: `[2026-12-25T08:14:02Z] INFO  auth-service: login ok user=ops-lead@acme-demo.test ip=203.0.113.42
[2026-12-25T08:14:05Z] DEBUG llm-gateway: calling provider with key=sk-proj-DEMO9f8a7b6c5d4e3f2a1b0c9d8e7f6a
[2026-12-25T08:14:07Z] WARN  ci-runner: leaked token ghp_DEMO1234567890abcdef1234567890 in env
[2026-12-25T08:14:09Z] INFO  s3-sync: using AWS key AKIAIOSFODNN7EXAMPLE from 198.51.100.17
[2026-12-25T08:14:11Z] ERROR billing-hook: Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRlbW8gVXNlciJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
[2026-12-25T08:14:13Z] INFO  retry: stripe key sk_test_51DEMO00000000000000000000 failed timeout from 203.0.113.42`,
  },
  {
    id: 'cn_hr',
    labelEn: 'CN/EN HR CSV',
    labelZh: '中英文人事表格 CSV',
    filename: 'hr-payroll-sample.csv',
    format: 'csv',
    content: `emp_id,name,department,email,mobile,id_number,office_ip,salary_cny
E001,张伟,工程部,zhangwei@demo-corp.cn,13800138000,11010519491231002X,10.24.18.5,28000
E002,李敏,产品部,limin@demo-corp.cn,13912345678,440524188001010014,10.24.18.6,24000
E003,王强,财务部,wangqiang@demo-corp.cn,+86 18611112222,11010519491231002X,10.24.18.9,22000
E004,Sophia Lin,Growth,sophia.lin@demo-corp.cn,13800138000,110101199003077758,192.168.10.12,26500`,
  },
];
