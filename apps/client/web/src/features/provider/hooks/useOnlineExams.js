'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';

/** Every application of this provider assessed by an online exam. */
export function useMyOnlineExams(enabled = true) {
  return useQuery({
    queryKey: providerKeys.myOnlineExams(),
    queryFn: providerApi.myOnlineExams,
    enabled,
    staleTime: 30_000,
  });
}

/** The exam card of one application: state, window, attempts left. */
export function useOnlineExam(applicationId, enabled = true) {
  return useQuery({
    queryKey: providerKeys.onlineExam(applicationId),
    queryFn: () => providerApi.onlineExamForApplication(applicationId),
    enabled: enabled && Boolean(applicationId),
    staleTime: 15_000,
  });
}

/** The running attempt (questions + saved answers). Never cached across focus changes. */
export function useExamAttempt(attemptId, enabled = true) {
  return useQuery({
    queryKey: providerKeys.examAttempt(attemptId),
    queryFn: () => providerApi.examAttempt(attemptId),
    enabled: enabled && Boolean(attemptId),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

/** Starting (or resuming) an attempt. The server fixes the clock. */
export function useStartExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (applicationId) => providerApi.startExam(applicationId),
    onSuccess: (attempt) => {
      if (attempt?.attemptId) queryClient.setQueryData(providerKeys.examAttempt(attempt.attemptId), attempt);
      queryClient.invalidateQueries({ queryKey: ['provider', 'online-exams'] });
    },
  });
}

/** Autosaving answers. Called with the whole answer list the runner holds. */
export function useSaveExamAnswers(attemptId) {
  return useMutation({
    mutationFn: (answers) => providerApi.saveExamAnswers(attemptId, answers),
  });
}

export function useSubmitExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ attemptId, answers }) => providerApi.submitExam(attemptId, answers),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['provider', 'online-exams'] });
      queryClient.invalidateQueries({ queryKey: ['provider', 'service-applications'] });
    },
  });
}

export function useConfirmPractical() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (examId) => providerApi.confirmPractical(examId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['provider', 'service-applications'] }),
  });
}

export function useReschedulePractical() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ examId, reason, preferredTimes }) => providerApi.reschedulePractical(examId, { reason, preferredTimes }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['provider', 'service-applications'] }),
  });
}
