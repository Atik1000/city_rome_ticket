'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { ModalHeader, AlertModalHeader } from '@/components/dashboard/modal-header'
import { Checkbox } from '@/components/ui/checkbox'
import {
  SCOPE_TOPICS,
  SCOPE_ACTIONS,
  SCOPE_TOPIC_LABELS,
  defaultScopes,
  normalizeScopes,
  type Scopes,
  type ScopeTopic,
  type ScopeAction,
} from '@iconic/db/permissions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogFooter,
  } from '@/components/ui/alert-dialog'
import { Loader2, UserRound, CheckCircle2, AlertCircle } from 'lucide-react'
import { createAuthUser, getAuthUserDetail, updateAuthUser, AuthUser } from '@/app/lib/api'
import { useAuth } from '@/app/contexts/auth-context'

interface UserFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
  user?: AuthUser | null // present = edit mode
}

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  password: '',
}

const ACTION_LABELS: Record<ScopeAction, string> = { read: 'Read', write: 'Write', delete: 'Delete' }

export function UserFormModal({ isOpen, onClose, onSaved, user }: UserFormModalProps) {
  const { token } = useAuth()
  const isEdit = !!user
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [initialData, setInitialData] = useState<AuthUser | null>(null)
  const [formData, setFormData] = useState(emptyForm)
  // New admins start with Read + Write on every topic.
  const [scopes, setScopes] = useState<Scopes>(defaultScopes)
  const fullAccess = !!initialData?.full_access

  const toggleScope = (topic: ScopeTopic, action: ScopeAction, checked: boolean) => {
    setScopes((prev) => {
      let next = checked ? [...prev[topic], action] : prev[topic].filter((a) => a !== action)
      // Write and Delete are useless without being able to see the list.
      if (checked && action !== 'read' && !next.includes('read')) next.push('read')
      if (!checked && action === 'read') next = []
      return { ...prev, [topic]: SCOPE_ACTIONS.filter((a) => next.includes(a)) }
    })
  }

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean
    title: string
    description: string
    type: 'success' | 'error'
  }>({
    isOpen: false,
    title: '',
    description: '',
    type: 'success',
  })

  useEffect(() => {
    if (!isOpen) return
    if (user?.id && token) {
      const fetchUser = async () => {
        try {
          setLoading(true)
          const detail = await getAuthUserDetail(token, user.id!.toString())
          setInitialData(detail)
          setFormData({
            first_name: detail.first_name,
            last_name: detail.last_name,
            email: detail.email,
            phone: detail.phone || '',
            password: '', // Password usually shouldn't be populated for security
          })
          setScopes(normalizeScopes(detail.scopes))
        } catch (error) {
          console.error('Error fetching user detail:', error)
        } finally {
          setLoading(false)
        }
      }
      fetchUser()
    } else {
      setInitialData(null)
      setFormData(emptyForm)
      setScopes(defaultScopes())
    }
  }, [isOpen, user, token])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const buildErrorMessage = (error: any, fallback: string) => {
    let errorMessage = fallback
    if (typeof error === 'object' && error !== null) {
      // Handle specific field errors from API structure provided
      const errorDetails = Object.entries(error)
        .map(([field, messages]) => {
          if (Array.isArray(messages)) {
            return `${field}: ${messages.join(', ')}`
          }
          return null
        })
        .filter(Boolean)
        .join('\n')

      if (errorDetails) {
        errorMessage = errorDetails
      } else if (error.detail) {
        errorMessage = error.detail
      }
    }
    return errorMessage
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return

    setSaving(true)
    try {
      if (isEdit) {
        if (!user?.id || !initialData) return

        // Create patch data containing only changed fields
        const patchData: any = {}
        if (formData.first_name !== initialData.first_name) patchData.first_name = formData.first_name
        if (formData.last_name !== initialData.last_name) patchData.last_name = formData.last_name
        if (formData.email !== initialData.email) patchData.email = formData.email
        if (formData.phone !== (initialData.phone || '')) patchData.phone = formData.phone
        if (formData.password) patchData.password = formData.password
        if (!fullAccess && JSON.stringify(scopes) !== JSON.stringify(normalizeScopes(initialData.scopes))) {
          patchData.scopes = scopes
        }

        if (Object.keys(patchData).length === 0) {
          setSaving(false)
          onClose()
          return
        }

        await updateAuthUser(token, user.id.toString(), patchData)
        setAlertConfig({
          isOpen: true,
          title: 'Success',
          description: 'Admin has been updated successfully.',
          type: 'success',
        })
      } else {
        await createAuthUser(token, { ...formData, role: 'admin', scopes })
        setAlertConfig({
          isOpen: true,
          title: 'Success',
          description: 'Admin has been created successfully.',
          type: 'success',
        })
      }
    } catch (error: any) {
      console.error(isEdit ? 'Error updating user:' : 'Error creating user:', error)
      setAlertConfig({
        isOpen: true,
        title: 'Error',
        description: buildErrorMessage(
          error,
          isEdit ? 'An error occurred while updating the user.' : 'An error occurred while creating the user.'
        ),
        type: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleAlertClose = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }))
    if (alertConfig.type === 'success') {
      onSaved()
      onClose()
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <ModalHeader
            icon={UserRound}
            title={isEdit ? 'Update Admin' : 'Add New Admin'}
            description={
              isEdit
                ? 'Edit this admin’s details and scopes'
                : 'Give a team member access to the admin panel and choose what they can do'
            }
          />

          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    name="first_name"
                    placeholder="John"
                    value={formData.first_name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    name="last_name"
                    placeholder="Doe"
                    value={formData.last_name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john.doe@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  placeholder="+8801XXXXXXXXX"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">
                  {isEdit ? 'Password (leave blank to keep current)' : 'Password'}
                </Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  required={!isEdit}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Input id="role" value="Admin" readOnly disabled aria-describedby="role-help" />
                <p id="role-help" className="text-xs text-muted-foreground">
                  Every team member is an Admin. What they can do is set by the scopes below.
                </p>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-foreground">Scopes</legend>
                {fullAccess ? (
                  <p className="rounded-lg border border-border bg-secondary/40 px-3 py-2.5 text-sm text-muted-foreground">
                    This is an owner account with full access to everything, including user management.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-secondary/50 text-left">
                          <th scope="col" className="px-3 py-2 font-medium text-muted-foreground">Topic</th>
                          {SCOPE_ACTIONS.map((action) => (
                            <th key={action} scope="col" className="px-3 py-2 text-center font-medium text-muted-foreground">
                              {ACTION_LABELS[action]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {SCOPE_TOPICS.map((topic) => (
                          <tr key={topic} className="border-t border-border/70">
                            <th scope="row" className="px-3 py-2.5 text-left font-medium text-foreground">
                              {SCOPE_TOPIC_LABELS[topic]}
                            </th>
                            {SCOPE_ACTIONS.map((action) => (
                              <td key={action} className="px-3 py-2.5 text-center">
                                <Checkbox
                                  checked={scopes[topic].includes(action)}
                                  onCheckedChange={(v) => toggleScope(topic, action, v === true)}
                                  aria-label={`${SCOPE_TOPIC_LABELS[topic]}: ${ACTION_LABELS[action]}`}
                                  className="cursor-pointer"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </fieldset>

              <div className="flex gap-2 border-t border-border/70 pt-5 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="flex-1 border-border bg-transparent cursor-pointer"
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-lg shadow-primary/15"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isEdit ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    isEdit ? 'Update Admin' : 'Add Admin'
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={alertConfig.isOpen} onOpenChange={(open) => !open && handleAlertClose()}>
        <AlertDialogContent>
          <AlertModalHeader
            icon={alertConfig.type === 'success' ? CheckCircle2 : AlertCircle}
            tone={alertConfig.type === 'success' ? 'success' : 'destructive'}
            title={alertConfig.title}
            description={alertConfig.description}
          />
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleAlertClose}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
