/**
 * src/features/services/components/ServiceAccessDetail.tsx
 * ------------------------------------------------------------------
 * Detailed view for a service access request with tabs for overview, exams, and card.
 */

'use client';

import { useState } from 'react';
import { CheckCircle, XCircle, UserMinus, Calendar, ArrowLeft, AlertCircle, Edit, Eye } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import {
  getAccessStatusBadgeClass,
  getAccessStatusLabel,
  getExamStatusBadgeClass,
  getExamResultBadgeClass,
  type ServiceAccessDetail,
} from '../hooks/useServices';
import type {
  ServiceActionResult,
  ScheduleExamRequest,
  UpdateExamRequest,
  CompleteExamRequest,
} from '../types';

interface ServiceAccessDetailProps {
  access: ServiceAccessDetail | null;
  onClose: () => void;
  onApprove?: (id: string) => Promise<ServiceActionResult>;
  onReject?: (id: string, reason: string) => Promise<ServiceActionResult>;
  onRevoke?: (id: string, reason: string, password: string) => Promise<ServiceActionResult>;
  onScheduleExam?: (accessId: string, data: ScheduleExamRequest) => Promise<ServiceActionResult>;
  onUpdateExam?: (accessId: string, examId: string, data: UpdateExamRequest) => Promise<ServiceActionResult>;
  onCompleteExam?: (accessId: string, examId: string, data: CompleteExamRequest) => Promise<ServiceActionResult>;
  onCancelExam?: (accessId: string, examId: string) => Promise<ServiceActionResult>;
}

export function ServiceAccessDetail({
  access,
  onClose,
  onApprove,
  onReject,
  onRevoke,
  onScheduleExam,
  onUpdateExam,
  onCompleteExam,
  onCancelExam,
}: ServiceAccessDetailProps) {
    const [activeTab, setActiveTab] = useState<'overview' | 'exams' | 'card'>('overview');
  const [confirmAction, setConfirmAction] = useState<'approve' | 'reject' | 'revoke' | 'scheduleExam' | null>(null);
  const [confirmExamId, setConfirmExamId] = useState<string | null>(null);
  const [confirmExamAction, setConfirmExamAction] = useState<'complete' | 'update' | 'cancel' | null>(null);
  const [examFormData, setExamFormData] = useState({
    examType: 'online' as 'online' | 'offline',
    scheduledAt: '',
    meetingUrl: '',
    location: '',
    description: '',
  });
  const [completeFormData, setCompleteFormData] = useState({
    checklist: [] as boolean[],
    notes: '',
  });
  const [rejectReason, setRejectReason] = useState('');
  const [revokeReason, setRevokeReason] = useState('');
  const [revokePassword, setRevokePassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!access) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Select an access request to view details</p>
      </div>
    );
  }

  const handleAction = async (action: 'approve' | 'reject' | 'revoke' | 'scheduleExam') => {
    if (!access) return;
    setIsSubmitting(true);
    try {
      if (action === 'approve' && onApprove) {
        const result = await onApprove(access.access.id);
        if (result.success) {
          toast.success('Access approved successfully');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      } else if (action === 'reject' && onReject && rejectReason.trim()) {
        const result = await onReject(access.access.id, rejectReason);
        if (result.success) {
          toast.success('Access rejected');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      } else if (action === 'revoke' && onRevoke && revokeReason.trim() && revokePassword.trim()) {
        const result = await onRevoke(access.access.id, revokeReason, revokePassword);
        if (result.success) {
          toast.success('Access revoked');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      } else if (action === 'scheduleExam' && onScheduleExam) {
        const data = {
          examType: examFormData.examType,
          scheduledAt: examFormData.scheduledAt,
          ...(examFormData.examType === 'online' ? { meetingUrl: examFormData.meetingUrl } : { location: examFormData.location }),
          description: examFormData.description || undefined,
        };
        const result = await onScheduleExam(access.access.id, data);
        if (result.success) {
          toast.success('Exam scheduled');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      }
    } finally {
      setIsSubmitting(false);
      setConfirmAction(null);
    }
  };

  const handleExamAction = async (action: 'complete' | 'update' | 'cancel', examId: string) => {
    if (!access) return;
    setIsSubmitting(true);
    try {
      if (action === 'complete' && onCompleteExam) {
        const result = await onCompleteExam(access.access.id, examId, completeFormData);
        if (result.success) {
          toast.success('Exam completed');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      } else if (action === 'update' && onUpdateExam) {
        const result = await onUpdateExam(access.access.id, examId, examFormData);
        if (result.success) {
          toast.success('Exam updated');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      } else if (action === 'cancel' && onCancelExam) {
        const result = await onCancelExam(access.access.id, examId);
        if (result.success) {
          toast.success('Exam cancelled');
          onClose();
        } else {
          toast.error(result.error ?? 'Action failed');
        }
      }
    } finally {
      setIsSubmitting(false);
      setConfirmExamAction(null);
      setConfirmExamId(null);
    }
  };

  const canApprove = access.access.status === 'in_assessment';
  const canReject = access.access.status === 'requested' || access.access.status === 'in_assessment';
  const canRevoke = access.access.status === 'approved';
  const canSchedule = access.catalog?.requiresPracticalExam && (access.access.status === 'requested' || access.access.status === 'in_assessment');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h2 className="text-2xl font-bold">{access.catalog?.nameEn || 'Unknown Service'}</h2>
              <p className="text-muted-foreground">{access.catalog?.nameAr || ''}</p>
            </div>
            <Badge className={getAccessStatusBadgeClass(access.access.status)}>
              {getAccessStatusLabel(access.access.status)}
            </Badge>
          </div>
          <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
            <span>Provider: {access.provider?.fullName || '—'}</span>
            <span className="mx-2">•</span>
            <span>Code: <span className="font-mono">{access.catalog?.code || '—'}</span></span>
            <span className="mx-2">•</span>
            <span>Requested: {new Date(access.access.requestedAt).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canApprove && onApprove && (
            <Button onClick={() => setConfirmAction('approve')}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Approve
            </Button>
          )}
          {canReject && onReject && (
            <Button variant="destructive" onClick={() => setConfirmAction('reject')}>
              <XCircle className="mr-2 h-4 w-4" />
              Reject
            </Button>
          )}
          {canRevoke && onRevoke && (
            <Button variant="destructive" onClick={() => setConfirmAction('revoke')}>
              <UserMinus className="mr-2 h-4 w-4" />
              Revoke
            </Button>
          )}
          {canSchedule && onScheduleExam && (
            <Button variant="outline" onClick={() => { setExamFormData({ examType: 'online', scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16), meetingUrl: '', location: '', description: '' }); setConfirmAction('scheduleExam'); }}>
              <Calendar className="mr-2 h-4 w-4" />
              Schedule Exam
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'overview' | 'exams' | 'card')}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="exams">Practical Exams</TabsTrigger>
          <TabsTrigger value="card">Service Card</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Provider Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Provider Information</CardTitle>
            </CardHeader>
            <CardContent>
              {access.provider ? (
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Full Name</Label>
                    <p className="font-medium">{access.provider.fullName}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Years of Experience</Label>
                    <p>{access.provider.yearsOfExperience ?? 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Rating</Label>
                    <p>{access.provider.ratingAvg !== null ? `${access.provider.ratingAvg.toFixed(1)} (${access.provider.ratingCount} reviews)` : 'No ratings'}</p>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs text-muted-foreground">Profession</Label>
                    <p>{access.provider.profession ? `${access.provider.profession.nameEn} (${access.provider.profession.code})` : 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Approved Provider</Label>
                    <Badge variant={access.provider.isApproved ? 'default' : 'outline'}>
                      {access.provider.isApproved ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Application ID</Label>
                    <p className="font-mono text-sm">{access.provider.applicationId || 'N/A'}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Provider information not available</p>
              )}
            </CardContent>
          </Card>

          {/* Service Catalog Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Service Catalog Details</CardTitle>
            </CardHeader>
            <CardContent>
              {access.catalog ? (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label className="text-xs text-muted-foreground">Name (EN)</Label>
                      <p className="font-medium">{access.catalog.nameEn}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Name (AR)</Label>
                      <p className="font-medium">{access.catalog.nameAr}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Code</Label>
                      <p className="font-mono">{access.catalog.code}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Requires Practical Exam</Label>
                      <Badge variant={access.catalog.requiresPracticalExam ? 'default' : 'outline'}>
                        {access.catalog.requiresPracticalExam ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Status</Label>
                      <Badge variant={access.catalog.isActive ? 'default' : 'outline'}>
                        {access.catalog.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </div>

                  {/* Requirements */}
                  <Separator />
                  <div>
                    <Label className="text-xs text-muted-foreground mb-2 block">Requirements</Label>
                    <div className="grid gap-4 md:grid-cols-3">
                      {access.catalog.requirements.length > 0 ? (
                        <>
                          <div className="md:col-span-3">
                            <ul className="list-disc list-inside text-sm space-y-1">
                              {access.catalog.requirements.map((req, idx) => (
                                <li key={idx}>{req}</li>
                              ))}
                            </ul>
                          </div>
                        </>
                      ) : (
                        <div className="md:col-span-3 text-muted-foreground">No specific requirements</div>
                      )}
                    </div>
                  </div>

                  {/* Eligibility */}
                  {access.catalog.eligibility && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Eligibility</Label>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <Label className="text-xs text-muted-foreground">Min Years Experience</Label>
                            <p>{access.catalog.eligibility!.minYearsExperience ?? 'Not set'}</p>
                          </div>
                          <div>
                            <Label className="text-xs text-muted-foreground">Min Rating</Label>
                            <p>{access.catalog.eligibility!.minRating ?? 'Not set'}</p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Duration Options */}
                  {access.catalog.durationOptions && access.catalog.durationOptions.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Duration Options</Label>
                        <div className="flex flex-wrap gap-2">
                          {access.catalog.durationOptions.map((opt, idx) => (
                            <Badge key={idx} variant="outline">
                              {opt.minutes} min ({opt.labelEn || opt.labelAr || 'No label'})
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Price Reference */}
                  {access.catalog.priceReference && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Price Reference (EGP)</Label>
                        <div className="grid gap-4 md:grid-cols-2">
                          {access.catalog.priceReference.min !== undefined && (
                            <div>
                              <Label className="text-xs text-muted-foreground">Min</Label>
                              <p className="font-medium">{access.catalog.priceReference.min!.toLocaleString()} EGP</p>
                            </div>
                          )}
                          {access.catalog.priceReference.max !== undefined && (
                            <div>
                              <Label className="text-xs text-muted-foreground">Max</Label>
                              <p className="font-medium">{access.catalog.priceReference.max!.toLocaleString()} EGP</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Practical Checklist */}
                  {access.catalog.practicalChecklist && access.catalog.practicalChecklist.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Practical Checklist</Label>
                        <div className="space-y-2">
                          {access.catalog.practicalChecklist.map((chk, idx) => (
                            <div key={idx} className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
                              <span className="flex-1">{chk.item}</span>
                              {chk.required && <Badge variant="default" className="text-xs">Required</Badge>}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">Catalog information not available</p>
              )}
            </CardContent>
          </Card>

          {/* Access Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Access Request Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Requested At</Label>
                  <p>{new Date(access.access.requestedAt).toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Reviewed At</Label>
                  <p>{access.access.reviewedAt ? new Date(access.access.reviewedAt).toLocaleString() : '—'}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Revoked At</Label>
                  <p>{access.access.revokedAt ? new Date(access.access.revokedAt).toLocaleString() : '—'}</p>
                </div>
              </div>

              {access.access.rejectionReason && (
                <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-900/20">
                  <Label className="text-xs text-muted-foreground mb-1 block">Rejection Reason</Label>
                  <p className="text-red-800 dark:text-red-200">{access.access.rejectionReason}</p>
                </div>
              )}

              {access.access.revocationReason && (
                <div className="p-4 border border-orange-200 dark:border-orange-800 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                  <Label className="text-xs text-muted-foreground mb-1 block">Revocation Reason</Label>
                  <p className="text-orange-800 dark:text-orange-200">{access.access.revocationReason}</p>
                </div>
              )}

              {access.access.reviewedBy && (
                <div>
                  <Label className="text-xs text-muted-foreground">Reviewed By</Label>
                  <p>{access.access.reviewedBy.name} ({access.access.reviewedBy.email}) - {access.access.reviewedBy.role}</p>
                </div>
              )}

              {access.access.revokedBy && (
                <div>
                  <Label className="text-xs text-muted-foreground">Revoked By</Label>
                  <p>{access.access.revokedBy.name} ({access.access.revokedBy.email}) - {access.access.revokedBy.role}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Blockers */}
          {access.blockers && access.blockers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                  Blockers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {access.blockers.map((blocker, idx) => (
                    <div key={idx} className="p-3 border border-orange-200 dark:border-orange-800 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                      <p className="font-mono text-sm text-orange-800 dark:text-orange-200">{blocker.code}</p>
                      <p className="text-orange-700 dark:text-orange-300">{blocker.message}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {access.readyToApprove && (
            <Card className="border-green-200 dark:border-green-800">
              <CardContent className="p-4 bg-green-50 dark:bg-green-900/20">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-6 w-6 text-green-500" />
                  <div>
                    <p className="font-medium text-green-800 dark:text-green-200">Ready to Approve</p>
                    <p className="text-sm text-green-700 dark:text-green-300">All requirements met. This access request can be approved.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Exams Tab */}
        <TabsContent value="exams" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Practical Exams</CardTitle>
                {canSchedule && onScheduleExam && (
                  <Button variant="outline" size="sm" onClick={() => { setExamFormData({ examType: 'online', scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16), meetingUrl: '', location: '', description: '' }); setConfirmAction('scheduleExam'); }}>
                    <Calendar className="mr-2 h-4 w-4" />
                    Schedule Exam
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {access.exams && access.exams.length > 0 ? (
                <div className="space-y-4">
                  {access.exams.map(exam => (
                    <div key={exam.id} className="border rounded-lg p-4 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{exam.examType === 'online' ? 'Online Exam' : 'Offline Exam'}</p>
                          <p className="text-sm text-muted-foreground">
                            {exam.description || 'No description'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getExamStatusBadgeClass(exam.status)}>
                            {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                          </Badge>
                          {exam.result !== 'pending' && (
                            <Badge className={getExamResultBadgeClass(exam.result)} variant="outline">
                              {exam.result.charAt(0).toUpperCase() + exam.result.slice(1)}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-4">
                        <div>
                          <Label className="text-xs text-muted-foreground">Scheduled</Label>
                          <p>{exam.scheduledAt ? new Date(exam.scheduledAt).toLocaleString() : 'Not scheduled'}</p>
                        </div>
                        {exam.examType === 'online' && exam.meetingUrl && (
                          <div>
                            <Label className="text-xs text-muted-foreground">Meeting URL</Label>
                            <p className="text-sm"><a href={exam.meetingUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{exam.meetingUrl}</a></p>
                          </div>
                        )}
                        {exam.examType === 'offline' && exam.location && (
                          <div>
                            <Label className="text-xs text-muted-foreground">Location</Label>
                            <p>{exam.location}</p>
                          </div>
                        )}
                        {exam.reviewedBy && (
                          <div>
                            <Label className="text-xs text-muted-foreground">Reviewed By</Label>
                            <p>{exam.reviewedBy.name} ({exam.reviewedBy.role})</p>
                          </div>
                        )}
                      </div>

                      {exam.checklist && exam.checklist.length > 0 && (
                        <div>
                          <Label className="text-xs text-muted-foreground mb-2 block">Checklist</Label>
                          <div className="space-y-1">
                            {exam.checklist.map((chk, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-sm">
                                <span className={chk.passed === true ? 'text-green-600' : chk.passed === false ? 'text-red-600' : 'text-muted-foreground'}>
                                  {chk.passed === true ? '✓' : chk.passed === false ? '✗' : '○'}
                                </span>
                                <span>{chk.item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {exam.notes && (
                        <div className="p-3 bg-muted/30 rounded-lg">
                          <Label className="text-xs text-muted-foreground mb-1 block">Notes</Label>
                          <p className="text-sm">{exam.notes}</p>
                        </div>
                      )}

                      {/* Exam Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t">
                        {exam.status === 'scheduled' && (
                          <>
                            <Button variant="outline" size="sm" onClick={() => {
                              setExamFormData({
                                examType: exam.examType,
                                scheduledAt: exam.scheduledAt ? new Date(exam.scheduledAt).toISOString().slice(0, 16) : '',
                                meetingUrl: exam.meetingUrl || '',
                                location: exam.location || '',
                                description: exam.description || '',
                              });
                              setConfirmExamId(exam.id);
                              setConfirmExamAction('update');
                            }}>
                              <Edit className="mr-2 h-4 w-4" />
                              Update
                            </Button>
                            <Button variant="default" size="sm" onClick={() => {
                              setCompleteFormData({
                                checklist: exam.checklist?.map(c => c.passed === true) || [],
                                notes: '',
                              });
                              setConfirmExamId(exam.id);
                              setConfirmExamAction('complete');
                            }}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Complete
                            </Button>
                            <Button variant="destructive" size="sm" onClick={() => {
                              setConfirmExamId(exam.id);
                              setConfirmExamAction('cancel');
                            }}>
                              <XCircle className="mr-2 h-4 w-4" />
                              Cancel
                            </Button>
                          </>
                        )}
                        {exam.status === 'completed' && (
                          <Button variant="outline" size="sm" disabled>
                            <Eye className="mr-2 h-4 w-4" />
                            View Result
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mt-4 text-lg font-medium">No exams scheduled</h3>
                  <p className="mt-2 text-muted-foreground">
                    {access.catalog?.requiresPracticalExam ? 'Schedule a practical exam to assess this provider.' : 'This service does not require a practical exam.'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Card Tab */}
        <TabsContent value="card" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Service Card</CardTitle>
            </CardHeader>
            <CardContent>
              {access.card ? (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Status</Label>
                      <Badge className={getCardStatusBadgeClass(access.card.status)}>
                        {access.card.status.charAt(0).toUpperCase() + access.card.status.slice(1)}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Price (EGP)</Label>
                      <p className="font-mono">{access.card.price ? access.card.price.toLocaleString() : 'Not set'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Duration</Label>
                      <p>{access.card.durationMinutes ? `${access.card.durationMinutes} min` : 'Not set'}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label className="text-xs text-muted-foreground">Published At</Label>
                      <p>{access.card.publishedAt ? new Date(access.card.publishedAt).toLocaleString() : 'Not published'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Card ID</Label>
                      <p className="font-mono text-sm">{access.card.id}</p>
                    </div>
                  </div>

                  {access.access.status === 'approved' && access.card.status === 'draft' && (
                    <div className="p-4 border border-blue-200 dark:border-blue-800 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                      <p className="text-blue-800 dark:text-blue-200">
                        This access has been approved but the service card is still in draft status.
                        The provider can publish it when ready.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No service card created yet. Card will be created upon approval.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialogs */}
      <Dialog open={confirmAction === 'approve'} onOpenChange={open => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Access Request</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to approve this access request? A service card will be created in draft status.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button onClick={() => handleAction('approve')} disabled={isSubmitting}>
              {isSubmitting ? 'Approving...' : 'Approve'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmAction === 'reject'} onOpenChange={open => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Access Request</DialogTitle>
            <DialogDescription>Please provide a reason for rejecting this access request.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="rejectReason" className="block mb-2">Rejection Reason *</Label>
            <Textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={4}
              required
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleAction('reject')} disabled={isSubmitting || !rejectReason.trim()}>
              {isSubmitting ? 'Rejecting...' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmAction === 'revoke'} onOpenChange={open => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Service Access</DialogTitle>
            <DialogDescription>This will revoke the provider's access to this service. This action requires your password for confirmation.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label htmlFor="revokeReason" className="block mb-2">Revocation Reason *</Label>
              <Textarea
                id="revokeReason"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Enter revocation reason..."
                rows={3}
                required
              />
            </div>
            <div>
              <Label htmlFor="revokePassword" className="block mb-2">Current Password *</Label>
              <Input
                id="revokePassword"
                type="password"
                value={revokePassword}
                onChange={(e) => setRevokePassword(e.target.value)}
                placeholder="Enter your password to confirm"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleAction('revoke')} disabled={isSubmitting || !revokeReason.trim() || !revokePassword.trim()}>
              {isSubmitting ? 'Revoking...' : 'Revoke Access'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmAction === 'scheduleExam'} onOpenChange={open => !open && setConfirmAction(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Practical Exam</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label htmlFor="examType" className="block mb-2">Exam Type *</Label>
              <Select value={examFormData.examType} onValueChange={(v) => setExamFormData({ ...examFormData, examType: v as 'online' | 'offline' })}>
                <SelectTrigger id="examType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="scheduledAt" className="block mb-2">Scheduled Date & Time *</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={examFormData.scheduledAt}
                onChange={(e) => setExamFormData({ ...examFormData, scheduledAt: e.target.value })}
                required
              />
            </div>
            {examFormData.examType === 'online' && (
              <div>
                <Label htmlFor="meetingUrl" className="block mb-2">Meeting URL *</Label>
                <Input
                  id="meetingUrl"
                  type="url"
                  value={examFormData.meetingUrl}
                  onChange={(e) => setExamFormData({ ...examFormData, meetingUrl: e.target.value })}
                  placeholder="https://meet.example.com/..."
                  required
                />
              </div>
            )}
            {examFormData.examType === 'offline' && (
              <div>
                <Label htmlFor="location" className="block mb-2">Location *</Label>
                <Input
                  id="location"
                  value={examFormData.location}
                  onChange={(e) => setExamFormData({ ...examFormData, location: e.target.value })}
                  placeholder="Clinic address, room number..."
                  required
                />
              </div>
            )}
            <div>
              <Label htmlFor="description" className="block mb-2">Description (Optional)</Label>
              <Textarea
                id="description"
                value={examFormData.description}
                onChange={(e) => setExamFormData({ ...examFormData, description: e.target.value })}
                placeholder="Additional instructions..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button onClick={() => handleAction('scheduleExam')} disabled={isSubmitting || !examFormData.scheduledAt || (examFormData.examType === 'online' && !examFormData.meetingUrl) || (examFormData.examType === 'offline' && !examFormData.location)}>
              {isSubmitting ? 'Scheduling...' : 'Schedule Exam'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Exam Action Dialogs */}
      <Dialog open={confirmExamAction === 'complete' && !!confirmExamId} onOpenChange={(open) => { if (!open) { setConfirmExamAction(null); setConfirmExamId(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Practical Exam</DialogTitle>
            <DialogDescription>Mark the exam as completed and record the results.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label className="block mb-2">Checklist</Label>
              <div className="space-y-2">
                {access?.exams?.find(e => e.id === confirmExamId)?.checklist?.map((chk, idx) => (
                  <label key={idx} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={completeFormData.checklist[idx] || false}
                      onCheckedChange={(checked) => {
                        const newChecklist = [...completeFormData.checklist];
                        newChecklist[idx] = checked;
                        setCompleteFormData({ ...completeFormData, checklist: newChecklist });
                      }}
                    />
                    <span>{chk.item}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="notes" className="block mb-2">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={completeFormData.notes}
                onChange={(e) => setCompleteFormData({ ...completeFormData, notes: e.target.value })}
                placeholder="Exam notes..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfirmExamAction(null); setConfirmExamId(null); }}>Cancel</Button>
            <Button onClick={() => handleExamAction('complete', confirmExamId!)} disabled={isSubmitting}>
              {isSubmitting ? 'Completing...' : 'Complete Exam'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmExamAction === 'update' && !!confirmExamId} onOpenChange={(open) => { if (!open) { setConfirmExamAction(null); setConfirmExamId(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Exam</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label htmlFor="examType" className="block mb-2">Exam Type *</Label>
              <Select value={examFormData.examType} onValueChange={(v) => setExamFormData({ ...examFormData, examType: v as 'online' | 'offline' })}>
                <SelectTrigger id="examType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="scheduledAt" className="block mb-2">Scheduled Date & Time *</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={examFormData.scheduledAt}
                onChange={(e) => setExamFormData({ ...examFormData, scheduledAt: e.target.value })}
                required
              />
            </div>
            {examFormData.examType === 'online' && (
              <div>
                <Label htmlFor="meetingUrl" className="block mb-2">Meeting URL *</Label>
                <Input
                  id="meetingUrl"
                  type="url"
                  value={examFormData.meetingUrl}
                  onChange={(e) => setExamFormData({ ...examFormData, meetingUrl: e.target.value })}
                  placeholder="https://meet.example.com/..."
                  required
                />
              </div>
            )}
            {examFormData.examType === 'offline' && (
              <div>
                <Label htmlFor="location" className="block mb-2">Location *</Label>
                <Input
                  id="location"
                  value={examFormData.location}
                  onChange={(e) => setExamFormData({ ...examFormData, location: e.target.value })}
                  placeholder="Clinic address, room number..."
                  required
                />
              </div>
            )}
            <div>
              <Label htmlFor="description" className="block mb-2">Description (Optional)</Label>
              <Textarea
                id="description"
                value={examFormData.description}
                onChange={(e) => setExamFormData({ ...examFormData, description: e.target.value })}
                placeholder="Additional instructions..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfirmExamAction(null); setConfirmExamId(null); }}>Cancel</Button>
            <Button onClick={() => handleExamAction('update', confirmExamId!)} disabled={isSubmitting || !examFormData.scheduledAt || (examFormData.examType === 'online' && !examFormData.meetingUrl) || (examFormData.examType === 'offline' && !examFormData.location)}>
              {isSubmitting ? 'Updating...' : 'Update Exam'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmExamAction === 'cancel' && !!confirmExamId} onOpenChange={(open) => { if (!open) { setConfirmExamAction(null); setConfirmExamId(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Exam</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to cancel this exam? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfirmExamAction(null); setConfirmExamId(null); }}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleExamAction('cancel', confirmExamId!)} disabled={isSubmitting}>
              {isSubmitting ? 'Cancelling...' : 'Cancel Exam'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper function for card status badge (re-export from hooks)
const getCardStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'published':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'draft':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    case 'unpublished':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400';
  }
};