{{- define "acme-tickets.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "acme-tickets.fullname" -}}
{{- default .Release.Name .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "acme-tickets.labels" -}}
app.kubernetes.io/name: {{ include "acme-tickets.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/component: api
app.kubernetes.io/part-of: acme-tickets
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version | replace "+" "_" }}
acme.io/environment: {{ .Values.app.env | quote }}
{{- end -}}

{{- define "acme-tickets.selectorLabels" -}}
app.kubernetes.io/name: {{ include "acme-tickets.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{- define "acme-tickets.serviceAccountName" -}}
{{- if .Values.serviceAccount.create -}}
{{- include "acme-tickets.fullname" . -}}
{{- else -}}
{{- default "default" .Values.serviceAccount.name -}}
{{- end -}}
{{- end -}}
