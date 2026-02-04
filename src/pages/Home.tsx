import { useState, useEffect, useRef } from 'react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Send, User, Bot, AlertTriangle, Building2, CreditCard, DollarSign, Shield, FileText, Briefcase, HelpCircle, Scale, TrendingUp, UserCheck, ClipboardList } from 'lucide-react'
import { cn } from '@/lib/utils'

// Agent IDs from response schemas
const AGENT_IDS = {
  ACCOUNT_MANAGEMENT: '6982f091e35d4557a9b578d9',
  DISPUTE_MANAGEMENT: '6982f0bc1ae7615e896e01ad',
  CARD_SERVICES: '6982f0d2c54f1f7c5ac0bea0',
  LOAN_CREDIT: '6982f0e8d23515d220597459',
  FRAUD_SECURITY: '6982f0ff30288e06db643e6b',
  TRANSACTION_PAYMENT: '6982f0a5f292d0c2c6942176',
  INVESTMENT_WEALTH: '6982f11630288e06db643e6c',
  COMPLAINT_RESOLUTION: '6982f12ac54f1f7c5ac0bea5',
  KYC_ONBOARDING: '6982f1404617dfd7d5c87e34',
  GENERAL_INQUIRY: '6982f15b1d2d8a7bf2fe5b8e',
  REGULATORY_COMPLIANCE: '6982f16f1d2d8a7bf2fe5b91',
  COLLECTIONS_OVERDUES: '6982f18430288e06db643e71',
}

// TypeScript interfaces from actual response schemas
interface AccountResult {
  account_number: string
  balance: number
  account_type: string
  transactions: any[]
  summary: string
}

interface DisputeResult {
  ticket_id: string
  dispute_type: string
  amount_disputed: string
  dispute_status: string
  estimated_resolution_days: string
  timeline: string
  summary: string
}

interface CardResult {
  card_number_masked: string
  card_type: string
  action: string
  card_status: string
  new_limit: string
  confirmation_id: string
  summary: string
}

interface LoanResult {
  loan_id: string
  loan_type: string
  loan_status: string
  outstanding_amount: number
  emi_amount: number
  next_emi_date: string
  prepayment_amount: number
  credit_score: number
  summary: string
}

interface FraudResult {
  alert_id: string
  alert_type: string
  risk_level: string
  verification_status: string
  action_taken: string
  case_id: string
  recommendations: string[]
  summary: string
}

interface TransactionResult {
  transaction_id: string
  transaction_type: string
  amount: string
  recipient: string
  transaction_status: string
  timestamp: string
  summary: string
}

interface InvestmentResult {
  portfolio_id: string
  total_value: number
  investments: any[]
  performance: string
  recommendations: any[]
  summary: string
}

interface ComplaintResult {
  ticket_id: string
  complaint_type: string
  complaint_status: string
  priority: string
  assigned_to: string
  estimated_resolution_date: string
  summary: string
}

interface KYCResult {
  kyc_status: string
  documents_required: any[]
  documents_submitted: any[]
  verification_progress: number
  next_steps: string[]
  summary: string
}

interface GeneralInquiryResult {
  inquiry_type: string
  answer: string
  locations: any[]
  related_products: any[]
  summary: string
}

interface RegulatoryResult {
  document_type: string
  financial_year: string
  total_tax_deducted: number
  documents_generated: any[]
  compliance_status: string
  summary: string
}

interface CollectionsResult {
  account_id: string
  total_overdue: number
  overdue_breakdown: any[]
  payment_plans: any[]
  settlement_options: any[]
  summary: string
}

interface ChatMessage {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
  agentResponse?: NormalizedAgentResponse
}

// Header component
function ChatHeader() {
  return (
    <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white p-4 shadow-lg">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Building2 className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold">SecureBank</h1>
            <p className="text-blue-200 text-sm">AI-Powered Customer Support</p>
          </div>
        </div>
        <Badge variant="outline" className="bg-green-500/20 text-white border-green-400">
          Online
        </Badge>
      </div>
    </div>
  )
}

// Typing indicator
function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
        <Bot className="h-5 w-5 text-white" />
      </div>
      <div className="bg-gray-100 rounded-lg p-3 max-w-md">
        <div className="flex gap-1">
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  )
}

// Quick action chips
const quickActions = [
  { label: 'Check Balance', icon: DollarSign, query: 'Show me my account balance' },
  { label: 'Card Services', icon: CreditCard, query: 'I need help with my credit card' },
  { label: 'Loan Status', icon: Briefcase, query: 'What is my current loan status?' },
  { label: 'Report Fraud', icon: Shield, query: 'I want to report a suspicious transaction' },
]

// Agent name detector
function detectAgentType(agentName: string): string {
  const name = agentName.toLowerCase()
  if (name.includes('account')) return 'account'
  if (name.includes('dispute')) return 'dispute'
  if (name.includes('card')) return 'card'
  if (name.includes('loan') || name.includes('credit')) return 'loan'
  if (name.includes('fraud') || name.includes('security')) return 'fraud'
  if (name.includes('transaction') || name.includes('payment')) return 'transaction'
  if (name.includes('investment') || name.includes('wealth')) return 'investment'
  if (name.includes('complaint')) return 'complaint'
  if (name.includes('kyc') || name.includes('onboarding')) return 'kyc'
  if (name.includes('regulatory') || name.includes('compliance')) return 'regulatory'
  if (name.includes('collection') || name.includes('overdue')) return 'collections'
  return 'general'
}

// Response rendering by agent type
function AgentResponseCard({ response }: { response: NormalizedAgentResponse }) {
  const agentType = detectAgentType(response.metadata?.agent_name || '')
  const result = response.result

  // Show escalation banner for fraud/high-risk
  const showEscalation = agentType === 'fraud' && (
    result.risk_level === 'high' ||
    result.risk_level === 'critical' ||
    result.verification_status === 'failed'
  )

  return (
    <div className="space-y-3">
      {showEscalation && (
        <Alert className="border-red-500 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            High-risk activity detected. A human agent will contact you shortly.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              {agentType === 'account' && <Building2 className="h-5 w-5 text-blue-600" />}
              {agentType === 'dispute' && <FileText className="h-5 w-5 text-orange-600" />}
              {agentType === 'card' && <CreditCard className="h-5 w-5 text-purple-600" />}
              {agentType === 'loan' && <Briefcase className="h-5 w-5 text-green-600" />}
              {agentType === 'fraud' && <Shield className="h-5 w-5 text-red-600" />}
              {agentType === 'transaction' && <DollarSign className="h-5 w-5 text-emerald-600" />}
              {agentType === 'investment' && <TrendingUp className="h-5 w-5 text-indigo-600" />}
              {agentType === 'complaint' && <ClipboardList className="h-5 w-5 text-amber-600" />}
              {agentType === 'kyc' && <UserCheck className="h-5 w-5 text-teal-600" />}
              {agentType === 'regulatory' && <Scale className="h-5 w-5 text-slate-600" />}
              {agentType === 'collections' && <AlertTriangle className="h-5 w-5 text-yellow-600" />}
              {agentType === 'general' && <HelpCircle className="h-5 w-5 text-blue-600" />}
              {response.metadata?.agent_name || 'Banking Agent'}
            </CardTitle>
            <Badge variant={response.status === 'success' ? 'default' : 'destructive'}>
              {response.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {/* Account Management */}
          {agentType === 'account' && (
            <div className="space-y-3">
              {result.account_number && (
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="font-medium text-gray-600">Account Number:</div>
                  <div className="font-mono">{result.account_number}</div>
                  <div className="font-medium text-gray-600">Account Type:</div>
                  <div>{result.account_type}</div>
                  <div className="font-medium text-gray-600">Balance:</div>
                  <div className="text-2xl font-bold text-green-600">
                    ${typeof result.balance === 'number' ? result.balance.toLocaleString() : '0.00'}
                  </div>
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-blue-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Dispute Management */}
          {agentType === 'dispute' && (
            <div className="space-y-3">
              {result.ticket_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Ticket ID:</span>
                    <span className="font-mono">{result.ticket_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Type:</span>
                    <span>{result.dispute_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Amount:</span>
                    <span className="font-semibold text-red-600">{result.amount_disputed}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Status:</span>
                    <Badge variant="outline">{result.dispute_status}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Resolution Time:</span>
                    <span>{result.estimated_resolution_days}</span>
                  </div>
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-orange-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Card Services */}
          {agentType === 'card' && (
            <div className="space-y-3">
              {result.card_number_masked && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Card Number:</span>
                    <span className="font-mono">{result.card_number_masked}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Card Type:</span>
                    <span>{result.card_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Action:</span>
                    <span className="font-semibold text-blue-600">{result.action}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Status:</span>
                    <Badge>{result.card_status}</Badge>
                  </div>
                  {result.new_limit && (
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600">New Limit:</span>
                      <span className="font-semibold">{result.new_limit}</span>
                    </div>
                  )}
                  {result.confirmation_id && (
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600">Confirmation:</span>
                      <span className="font-mono text-xs">{result.confirmation_id}</span>
                    </div>
                  )}
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-purple-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Loan & Credit */}
          {agentType === 'loan' && (
            <div className="space-y-3">
              {result.loan_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Loan ID:</span>
                    <span className="font-mono">{result.loan_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Type:</span>
                    <span>{result.loan_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Status:</span>
                    <Badge>{result.loan_status}</Badge>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Outstanding:</span>
                    <span className="text-lg font-bold text-red-600">
                      ${typeof result.outstanding_amount === 'number' ? result.outstanding_amount.toLocaleString() : '0'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">EMI Amount:</span>
                    <span className="font-semibold">
                      ${typeof result.emi_amount === 'number' ? result.emi_amount.toLocaleString() : '0'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Next EMI Date:</span>
                    <span>{result.next_emi_date || 'N/A'}</span>
                  </div>
                  {result.credit_score > 0 && (
                    <div className="flex justify-between mt-2 pt-2 border-t">
                      <span className="font-medium text-gray-600">Credit Score:</span>
                      <span className="text-xl font-bold text-green-600">{result.credit_score}</span>
                    </div>
                  )}
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-green-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Fraud & Security */}
          {agentType === 'fraud' && (
            <div className="space-y-3">
              {result.alert_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Alert ID:</span>
                    <span className="font-mono">{result.alert_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Type:</span>
                    <span>{result.alert_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Risk Level:</span>
                    <Badge variant={result.risk_level === 'high' || result.risk_level === 'critical' ? 'destructive' : 'default'}>
                      {result.risk_level}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Verification:</span>
                    <span>{result.verification_status}</span>
                  </div>
                  {result.action_taken && (
                    <div className="bg-yellow-50 p-2 rounded">
                      <span className="font-medium text-gray-600">Action Taken:</span>
                      <p className="text-sm mt-1">{result.action_taken}</p>
                    </div>
                  )}
                </div>
              )}
              {result.recommendations && Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
                <div className="bg-blue-50 p-3 rounded">
                  <div className="font-medium text-gray-700 mb-2">Recommendations:</div>
                  <ul className="space-y-1 text-sm">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-red-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Transaction & Payment */}
          {agentType === 'transaction' && (
            <div className="space-y-3">
              {result.transaction_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Transaction ID:</span>
                    <span className="font-mono text-xs">{result.transaction_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Type:</span>
                    <span>{result.transaction_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Amount:</span>
                    <span className="text-lg font-bold">{result.amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Recipient:</span>
                    <span>{result.recipient}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Status:</span>
                    <Badge>{result.transaction_status}</Badge>
                  </div>
                  {result.timestamp && (
                    <div className="text-xs text-gray-500 mt-2">
                      {result.timestamp}
                    </div>
                  )}
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-emerald-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Investment & Wealth */}
          {agentType === 'investment' && (
            <div className="space-y-3">
              {result.portfolio_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Portfolio ID:</span>
                    <span className="font-mono">{result.portfolio_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-600">Total Value:</span>
                    <span className="text-2xl font-bold text-indigo-600">
                      ${typeof result.total_value === 'number' ? result.total_value.toLocaleString() : '0'}
                    </span>
                  </div>
                  {result.performance && (
                    <div className="bg-indigo-50 p-2 rounded">
                      <span className="font-medium text-gray-600">Performance:</span>
                      <p className="text-sm mt-1">{result.performance}</p>
                    </div>
                  )}
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-indigo-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Complaint Resolution */}
          {agentType === 'complaint' && (
            <div className="space-y-3">
              {result.ticket_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Ticket ID:</span>
                    <span className="font-mono">{result.ticket_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Type:</span>
                    <span>{result.complaint_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Status:</span>
                    <Badge>{result.complaint_status}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Priority:</span>
                    <Badge variant={result.priority === 'high' ? 'destructive' : 'default'}>{result.priority}</Badge>
                  </div>
                  {result.assigned_to && (
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600">Assigned To:</span>
                      <span>{result.assigned_to}</span>
                    </div>
                  )}
                  {result.estimated_resolution_date && (
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600">Est. Resolution:</span>
                      <span>{result.estimated_resolution_date}</span>
                    </div>
                  )}
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-amber-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* KYC & Onboarding */}
          {agentType === 'kyc' && (
            <div className="space-y-3">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600">KYC Status:</span>
                  <Badge variant={result.kyc_status === 'complete' ? 'default' : 'outline'}>{result.kyc_status}</Badge>
                </div>
                {typeof result.verification_progress === 'number' && result.verification_progress > 0 && (
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-gray-600">Progress:</span>
                      <span className="font-semibold">{result.verification_progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-teal-600 h-2 rounded-full transition-all"
                        style={{ width: `${result.verification_progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              {result.next_steps && Array.isArray(result.next_steps) && result.next_steps.length > 0 && (
                <div className="bg-teal-50 p-3 rounded">
                  <div className="font-medium text-gray-700 mb-2">Next Steps:</div>
                  <ul className="space-y-1 text-sm">
                    {result.next_steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-teal-600 mt-1">•</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-teal-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Regulatory & Compliance */}
          {agentType === 'regulatory' && (
            <div className="space-y-3">
              {result.document_type && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Document Type:</span>
                    <span>{result.document_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Financial Year:</span>
                    <span>{result.financial_year}</span>
                  </div>
                  {typeof result.total_tax_deducted === 'number' && result.total_tax_deducted > 0 && (
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600">Total TDS:</span>
                      <span className="font-bold">${result.total_tax_deducted.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Compliance Status:</span>
                    <Badge variant={result.compliance_status === 'compliant' ? 'default' : 'outline'}>
                      {result.compliance_status}
                    </Badge>
                  </div>
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-slate-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Collections & Overdues */}
          {agentType === 'collections' && (
            <div className="space-y-3">
              {result.account_id && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Account ID:</span>
                    <span className="font-mono">{result.account_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-600">Total Overdue:</span>
                    <span className="text-2xl font-bold text-red-600">
                      ${typeof result.total_overdue === 'number' ? result.total_overdue.toLocaleString() : '0'}
                    </span>
                  </div>
                </div>
              )}
              {result.summary && (
                <p className="text-gray-700 bg-yellow-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* General Inquiry */}
          {agentType === 'general' && (
            <div className="space-y-3">
              {result.answer && (
                <p className="text-gray-700 bg-blue-50 p-3 rounded leading-relaxed">{result.answer}</p>
              )}
              {result.summary && result.summary !== result.answer && (
                <p className="text-gray-700 bg-gray-50 p-3 rounded">{result.summary}</p>
              )}
            </div>
          )}

          {/* Fallback - show summary if no specific rendering */}
          {!['account', 'dispute', 'card', 'loan', 'fraud', 'transaction', 'investment', 'complaint', 'kyc', 'regulatory', 'collections', 'general'].includes(agentType) && result.summary && (
            <p className="text-gray-700 bg-gray-50 p-3 rounded">{result.summary}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Message bubble component
function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.type === 'user'

  return (
    <div className={cn('flex items-start gap-3 mb-4', isUser ? 'flex-row-reverse' : '')}>
      <div className={cn(
        'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
        isUser ? 'bg-blue-900' : 'bg-blue-600'
      )}>
        {isUser ? <User className="h-5 w-5 text-white" /> : <Bot className="h-5 w-5 text-white" />}
      </div>

      <div className={cn('flex flex-col gap-2 max-w-2xl', isUser ? 'items-end' : 'items-start')}>
        <div className={cn(
          'rounded-lg p-3',
          isUser
            ? 'bg-blue-900 text-white'
            : 'bg-gray-100 text-gray-900'
        )}>
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {message.agentResponse && !isUser && (
          <div className="w-full">
            <AgentResponseCard response={message.agentResponse} />
          </div>
        )}

        <span className="text-xs text-gray-400 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  // Welcome message
  useEffect(() => {
    const welcomeMessage: ChatMessage = {
      id: '0',
      type: 'agent',
      content: 'Welcome to SecureBank Customer Support! How can I assist you today?',
      timestamp: new Date(),
      agentResponse: {
        status: 'success',
        result: {
          inquiry_type: 'greeting',
          answer: 'I can help you with account management, card services, loans, fraud reporting, disputes, transactions, investments, complaints, KYC verification, regulatory compliance, and general banking inquiries.',
          summary: 'AI Assistant ready to help with all your banking needs.',
        },
        metadata: {
          agent_name: 'General Inquiry Agent',
          timestamp: new Date().toISOString(),
        },
      },
    }
    setMessages([welcomeMessage])
  }, [])

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || loading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: messageText,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      // Use General Inquiry agent by default - it should route to appropriate sub-agent
      const result = await callAIAgent(messageText, AGENT_IDS.GENERAL_INQUIRY)

      const agentMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: result.response.message || result.response.result?.answer || result.response.result?.summary || 'I received your request.',
        timestamp: new Date(),
        agentResponse: result.response,
      }

      setMessages(prev => [...prev, agentMessage])
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: 'I apologize, but I encountered an error processing your request. Please try again.',
        timestamp: new Date(),
        agentResponse: {
          status: 'error',
          result: {
            summary: error instanceof Error ? error.message : 'Unknown error occurred',
          },
        },
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const handleQuickAction = (query: string) => {
    sendMessage(query)
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <ChatHeader />

      {/* Chat Area */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div ref={scrollRef} className="max-w-6xl mx-auto p-4 space-y-4">
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {loading && <TypingIndicator />}
          </div>
        </ScrollArea>
      </div>

      {/* Input Area */}
      <div className="border-t bg-white shadow-lg">
        <div className="max-w-6xl mx-auto p-4 space-y-3">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            {quickActions.map((action, idx) => {
              const Icon = action.icon
              return (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickAction(action.query)}
                  disabled={loading}
                  className="text-sm"
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {action.label}
                </Button>
              )
            })}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your banking query..."
              disabled={loading}
              className="flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit(e)
                }
              }}
            />
            <Button type="submit" disabled={loading || !input.trim()} className="bg-blue-900 hover:bg-blue-800">
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </form>

          <p className="text-xs text-gray-500 text-center">
            Powered by AI • Your data is secure and encrypted
          </p>
        </div>
      </div>
    </div>
  )
}
