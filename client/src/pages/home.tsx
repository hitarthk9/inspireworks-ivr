import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Phone, PhoneCall, PhoneOff, Globe, PlayCircle, User, AlertTriangle, Loader2, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { initiateCallSchema, type InitiateCallRequest, type CallResponse, type CallStatus } from "@shared/schema";

function StatusBadge({ status }: { status: CallStatus }) {
  const variants: Record<CallStatus, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
    "initiated": { variant: "secondary", label: "Initiated" },
    "ringing": { variant: "default", label: "Ringing" },
    "in-progress": { variant: "default", label: "In Progress" },
    "completed": { variant: "secondary", label: "Completed" },
    "failed": { variant: "destructive", label: "Failed" },
    "busy": { variant: "outline", label: "Busy" },
    "no-answer": { variant: "outline", label: "No Answer" },
  };

  const { variant, label } = variants[status] || { variant: "outline" as const, label: status };

  return (
    <Badge variant={variant} data-testid={`status-badge-${status}`}>
      {label}
    </Badge>
  );
}

function IVRFlowDiagram() {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold">IVR Call Flow</CardTitle>
        <CardDescription>Multi-level menu structure</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Level 1: Language Selection */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">Level 1</Badge>
            <span className="text-sm font-medium text-muted-foreground">Language Selection</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50 border border-border">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-mono text-sm font-semibold">
                1
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">English</span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50 border border-border">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-mono text-sm font-semibold">
                2
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Spanish</span>
              </div>
            </div>
          </div>
        </div>

        {/* Connector */}
        <div className="flex justify-center">
          <div className="w-px h-6 bg-border"></div>
        </div>

        {/* Level 2: Action Selection */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">Level 2</Badge>
            <span className="text-sm font-medium text-muted-foreground">Action Selection</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50 border border-border">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-chart-2/10 text-chart-2 font-mono text-sm font-semibold">
                1
              </div>
              <div className="flex items-center gap-2">
                <PlayCircle className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Play Audio</span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-md bg-muted/50 border border-border">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-chart-3/10 text-chart-3 font-mono text-sm font-semibold">
                2
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Live Associate</span>
              </div>
            </div>
          </div>
        </div>

        {/* Error Handling Note */}
        <div className="flex items-start gap-2 p-3 rounded-md bg-muted/30 border border-dashed border-border">
          <AlertTriangle className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <p className="text-xs text-muted-foreground">
            Invalid inputs will replay the current menu. The system handles unrecognized digits gracefully.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const { toast } = useToast();
  const [callState, setCallState] = useState<{
    callUuid?: string;
    status?: CallStatus;
    message?: string;
  } | null>(null);

  const [errorState, setErrorState] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const form = useForm<InitiateCallRequest>({
    resolver: zodResolver(initiateCallSchema),
    defaultValues: {
      phoneNumber: "",
    },
  });

  const initiateCallMutation = useMutation({
    mutationFn: async (data: InitiateCallRequest) => {
      const response = await apiRequest("POST", "/api/calls/initiate", data);
      return response.json() as Promise<CallResponse>;
    },
    onSuccess: (data) => {
      setErrorState(null);
      setCallState({
        callUuid: data.callUuid,
        status: data.status,
        message: data.message,
      });
      toast({
        title: "Call Initiated",
        description: `Call UUID: ${data.callUuid}`,
      });
    },
    onError: (error: Error) => {
      setCallState(null);
      // Parse error message to extract details
      let errorMessage = error.message;
      try {
        // Try to parse JSON from error message (format: "500: {json}")
        const jsonMatch = error.message.match(/\d+:\s*(\{.*\})/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[1]);
          errorMessage = parsed.message || parsed.error || error.message;
        }
      } catch {
        // Keep original message if parsing fails
      }
      
      setErrorState({
        title: "Failed to initiate call",
        message: errorMessage,
      });
      toast({
        title: "Failed to initiate call",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InitiateCallRequest) => {
    initiateCallMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary text-primary-foreground">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Plivo IVR Demo</h1>
              <p className="text-sm text-muted-foreground">InspireWorks Voice API Integration</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Call Initiation Card */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PhoneCall className="w-5 h-5" />
                  Initiate Outbound Call
                </CardTitle>
                <CardDescription>
                  Enter a phone number to start the IVR demo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs uppercase tracking-wide font-medium">
                            Phone Number
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="tel"
                              placeholder="+1234567890"
                              className="h-12 font-mono text-base"
                              data-testid="input-phone-number"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full h-12"
                      disabled={initiateCallMutation.isPending}
                      data-testid="button-initiate-call"
                    >
                      {initiateCallMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Initiating...
                        </>
                      ) : (
                        <>
                          <PhoneCall className="w-4 h-4 mr-2" />
                          Initiate Call
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Error Status Card */}
            {errorState && (
              <Card className="border-destructive/50">
                <CardContent className="pt-6">
                  <div 
                    role="alert" 
                    className="flex items-start gap-3"
                    data-testid="alert-error"
                  >
                    <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-medium text-destructive" data-testid="text-error-title">
                        {errorState.title}
                      </p>
                      <p className="text-sm text-muted-foreground" data-testid="text-error-message">
                        {errorState.message}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Call Status Card */}
            {callState && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      {callState.status === "completed" || callState.status === "failed" ? (
                        <PhoneOff className="w-4 h-4" />
                      ) : (
                        <PhoneCall className="w-4 h-4" />
                      )}
                      Call Status
                    </span>
                    {callState.status && <StatusBadge status={callState.status} />}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Call UUID</span>
                      <code className="font-mono text-xs bg-muted px-2 py-1 rounded" data-testid="text-call-uuid">
                        {callState.callUuid}
                      </code>
                    </div>
                    {callState.message && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Message</span>
                        <span data-testid="text-call-message">{callState.message}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* IVR Flow Visualization */}
          <IVRFlowDiagram />
        </div>
      </main>
    </div>
  );
}
