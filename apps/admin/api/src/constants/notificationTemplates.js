// The Arabic title and body of every notification the Admin API sends, by type and variant.
// Variables are written as {name}; services/notificationService.js fills them (a missing one becomes an empty string).
// The texts never contain staff names or staff-only notes (SCHEMA.md section 8).

module.exports = {
  application_decision: {
    approved: {
      title: 'تم قبول طلبك',
      body: 'مبروك! تم قبول طلب انضمامك كمقدّم خدمة. تقدر دلوقتي تختار الخدمات اللي بتقدّمها.',
    },
    rejected: {
      title: 'تم رفض طلبك',
      body: 'تم رفض طلب انضمامك. السبب: {reason}. تقدر تقدّم من جديد في أي وقت.',
    },
  },
  document_rejected: {
    default: { title: 'تم رفض أحد مستنداتك', body: 'تم رفض مستند «{documentLabel}». السبب: {reason}. ارفع نسخة جديدة.' },
  },
  assessment_scheduled: {
    interview: { title: 'تم تحديد موعد المقابلة', body: 'موعد المقابلة: {when}. {where}' },
    exam: { title: 'تم تحديد موعد الامتحان العملي', body: 'موعد الامتحان العملي{forService}: {when}. {where}' },
    exam_cancelled: { title: 'تم إلغاء موعد الامتحان العملي', body: 'تم إلغاء موعد الامتحان العملي{forService}. هنبلغك بموعد جديد.' },
  },
  assessment_result: {
    interview_passed: { title: 'تم اجتياز المقابلة', body: 'مبروك! نجحت في المقابلة.' },
    interview_failed: {
      title: 'لم يتم اجتياز المقابلة',
      body: 'للأسف لم تنجح في المقابلة، وتم رفض الطلب. تقدر تقدّم من جديد في أي وقت.',
    },
    exam_passed: { title: 'تم اجتياز الامتحان العملي', body: 'مبروك! نجحت في الامتحان العملي{forService}.' },
    exam_failed: {
      title: 'لم يتم اجتياز الامتحان العملي',
      body: 'للأسف لم تنجح في الامتحان العملي{forService}. تقدر تطلب الخدمة تاني بعد ٣٠ يوم.',
    },
  },
  service_approved: {
    default: { title: 'تم قبول خدمة', body: 'تم قبول خدمة «{serviceName}». أكمل بيانات الكارت وانشره عشان تظهر للمرضى.' },
  },
  service_rejected: {
    default: { title: 'تم رفض خدمة', body: 'تم رفض خدمة «{serviceName}». السبب: {reason}. تقدر تطلبها تاني بعد ٣٠ يوم.' },
  },
  service_revoked: {
    default: { title: 'تم سحب خدمة', body: 'تم سحب خدمة «{serviceName}». السبب: {reason}.' },
  },
  patient_verification_reviewed: {
    verified: { title: 'تم توثيق هويتك', body: 'تم قبول بطاقتك. تقدر دلوقتي تحجز وتبعت طلبات.' },
    rejected: { title: 'تم رفض توثيق الهوية', body: 'السبب: {reason}. ارفع صور جديدة وحاول تاني.' },
  },
  top_up_recorded: {
    default: { title: 'تم تسجيل شحن رصيدك', body: 'تم إضافة {amountEgp} جنيه لرصيدك.' },
  },
  top_up_rejected: {
    default: { title: 'تم رفض طلب الشحن', body: 'السبب: {reason}.' },
  },
  balance_adjusted: {
    credit: { title: 'تم تعديل رصيدك', body: 'تم إضافة {amountEgp} جنيه إلى رصيدك. السبب: {reason}.' },
    debit: { title: 'تم تعديل رصيدك', body: 'تم خصم {amountEgp} جنيه من رصيدك. السبب: {reason}.' },
  },
};
