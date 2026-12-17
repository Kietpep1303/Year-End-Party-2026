"use client";

import { toast } from "sonner";
import { CircleAlertIcon, ImageIcon, InfoIcon, PlusIcon, SearchIcon } from "lucide-react";
import { Hint, HintDetails, TruncatedText } from "@/components/data-display/hint";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Panel, Row } from "./demo-parts";

const BUTTON_VARIANTS = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const;
const BUTTON_SIZES = ["xs", "sm", "default", "lg"] as const;
const ICON_SIZES = ["icon-xs", "icon-sm", "icon", "icon-lg"] as const;
const BADGE_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "link",
  "inverted",
] as const;
// Status tags, as in ECP.
const STATUS_VARIANTS = [
  "neutral",
  "success",
  "danger",
  "warning",
  "brand",
  "info",
  "caution",
] as const;

export function ButtonDemo() {
  return (
    <>
      <Panel title="Variants and sizes">
        {BUTTON_VARIANTS.map((variant) => (
          <Row key={variant} label={`variant="${variant}"`}>
            {BUTTON_SIZES.map((size) => (
              <Button key={size} variant={variant} size={size}>
                {size}
              </Button>
            ))}
            {ICON_SIZES.map((size) => (
              <Button
                key={size}
                variant={variant}
                size={size}
                aria-label={size}
              >
                <PlusIcon />
              </Button>
            ))}
            <Button variant={variant} disabled>
              Disabled
            </Button>
          </Row>
        ))}
      </Panel>
      <Panel title="With icon">
        <Row>
          <Button>
            <PlusIcon data-icon="inline-start" />
            Add Location
          </Button>
          <Button variant="outline" disabled>
            <Spinner data-icon="inline-start" />
            Saving
          </Button>
        </Row>
      </Panel>
    </>
  );
}

export function BadgeDemo() {
  return (
    <>
      <Panel title="Status tags">
        {(["md", "sm"] as const).map((size) => (
          <Row key={size} label={`size="${size}" dot`}>
            {STATUS_VARIANTS.map((variant) => (
              <Badge key={variant} variant={variant} size={size} dot>
                {variant}
              </Badge>
            ))}
          </Row>
        ))}
        <Row label="without dot">
          {STATUS_VARIANTS.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </Row>
      </Panel>
      <Panel title="Other looks">
        <Row>
          {BADGE_VARIANTS.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </Row>
      </Panel>
    </>
  );
}

export function AlertDemo() {
  return (
    <Panel>
      <Alert>
        <InfoIcon />
        <AlertTitle>Default Alert</AlertTitle>
        <AlertDescription>Your changes were saved.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>Destructive Alert</AlertTitle>
        <AlertDescription>
          Could not reach the server. Try again later.
        </AlertDescription>
      </Alert>
    </Panel>
  );
}

export function EmptyDemo() {
  return (
    <Panel>
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ImageIcon />
          </EmptyMedia>
          <EmptyTitle>No Layout Yet</EmptyTitle>
          <EmptyDescription>
            Upload the floor plan of this room.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="lg">Upload Layout</Button>
        </EmptyContent>
      </Empty>
    </Panel>
  );
}

export function CardDemo() {
  return (
    <Panel>
      <Card className="max-w-sm">
        <CardHeader>
          <CardTitle>Ho Chi Minh Office</CardTitle>
          <CardDescription>Building · HCM-01</CardDescription>
          <CardAction>
            <Badge variant="success" dot>
              Active
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          Head office with 12 floors and 340 registered assets.
        </CardContent>
        <CardFooter className="gap-2">
          <Button size="sm">Open</Button>
          <Button size="sm" variant="outline">
            Edit
          </Button>
        </CardFooter>
      </Card>
    </Panel>
  );
}

export function DialogDemo() {
  return (
    <Panel>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" className="w-fit" />}>
          Open Dialog
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Location</DialogTitle>
            <DialogDescription>Fill in the details and save.</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ui-kit-dialog-name" required>
                Name
              </FieldLabel>
              <Input id="ui-kit-dialog-name" placeholder="Ho Chi Minh Office" />
            </Field>
            <Field>
              <FieldLabel htmlFor="ui-kit-dialog-code">Code</FieldLabel>
              <Input id="ui-kit-dialog-code" placeholder="HCM-01" />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function InputDemo() {
  return (
    <Panel>
      <Row label="states">
        <Input className="max-w-xs" placeholder="Placeholder" />
        <Input className="max-w-xs" placeholder="Disabled" disabled />
        <Input className="max-w-xs" placeholder="Invalid" aria-invalid />
      </Row>
      <Row label='inputSize="lg"'>
        <Input
          className="max-w-xs"
          inputSize="lg"
          placeholder="Login-size field"
        />
      </Row>
    </Panel>
  );
}

export function TextareaDemo() {
  return (
    <Panel>
      <Textarea className="max-w-md" placeholder="Write a note..." />
    </Panel>
  );
}

export function LabelDemo() {
  return (
    <Panel>
      <div className="flex max-w-xs flex-col gap-2">
        <Label htmlFor="ui-kit-label">Email</Label>
        <Input id="ui-kit-label" placeholder="name@company.com" />
      </div>
    </Panel>
  );
}

export function FieldDemo() {
  return (
    <Panel>
      <FieldSet className="max-w-md">
        <FieldLegend>Location</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="ui-kit-name" required>
              Name
            </FieldLabel>
            <Input id="ui-kit-name" placeholder="Ho Chi Minh Office" />
            <FieldDescription>Shown in lists and reports.</FieldDescription>
          </Field>
          <Field data-invalid>
            <FieldLabel htmlFor="ui-kit-code">Code</FieldLabel>
            <Input id="ui-kit-code" aria-invalid defaultValue="hcm 01" />
            <FieldError>Code may only contain A-Z, 0-9 and dashes.</FieldError>
          </Field>
        </FieldGroup>
      </FieldSet>
    </Panel>
  );
}

export function InputGroupDemo() {
  return (
    <Panel>
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput placeholder="Search locations..." />
        <InputGroupAddon align="inline-end">
          <InputGroupButton>Search</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Panel>
  );
}

export function TableDemo() {
  const rows = [
    {
      code: "HCM-01",
      name: "Ho Chi Minh Office",
      type: "Building",
      active: true,
    },
    { code: "HCM-01-F3", name: "Floor 3", type: "Floor", active: true },
    { code: "HN-02", name: "Ha Noi Office", type: "Building", active: false },
  ];

  return (
    <Panel>
      <Table>
        <TableCaption>Sample locations.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.code}>
              <TableCell className="font-mono">{row.code}</TableCell>
              <TableCell>{row.name}</TableCell>
              <TableCell>{row.type}</TableCell>
              <TableCell className="text-right">
                <Badge variant={row.active ? "success" : "neutral"} dot>
                  {row.active ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3}>Total</TableCell>
            <TableCell className="text-right">{rows.length}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </Panel>
  );
}

export function CheckboxDemo() {
  return (
    <Panel>
      <Row>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox defaultChecked />
          Ticked
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox />
          Not ticked
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox indeterminate />
          Some ticked
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox disabled />
          Disabled
        </label>
      </Row>
    </Panel>
  );
}

export function KbdDemo() {
  return (
    <Panel>
      <Row>
        <Kbd>M</Kbd>
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>Shift</Kbd>
          <Kbd>Z</Kbd>
        </KbdGroup>
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="outline" className="w-fit" />}
          >
            In a Tooltip
          </TooltipTrigger>
          <TooltipContent>
            Rectangle
            <Kbd>M</Kbd>
          </TooltipContent>
        </Tooltip>
      </Row>
    </Panel>
  );
}

export function TooltipDemo() {
  return (
    <>
      <Panel title="On a control: keeps its pointer">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" className="w-fit" />}>
            Hover Me
          </TooltipTrigger>
          <TooltipContent>Tooltip content</TooltipContent>
        </Tooltip>
      </Panel>
      <Panel title="On text (Hint, TruncatedText): the help cursor">
        <Row>
          <Hint label="Floor: Floor 5 · B1-5F">
            <span className="text-sm font-medium">Room 1</span>
          </Hint>
          <TruncatedText className="block w-32 truncate text-sm">A name too long for its column</TruncatedText>
          <TruncatedText className="block w-32 truncate text-sm">Short name</TruncatedText>
        </Row>
      </Panel>
      <Panel title="Details (HintDetails): label quiet, value bold, code in mono">
        <Row>
          <Hint
            label={
              <HintDetails
                details={[
                  { label: "Room", value: "Room 1", code: "B1-6F-R1" },
                  { label: "Zone", value: "Desk 3", code: "B1-6F-R1-S3" },
                  { label: "Started", value: "16:02 16 Nov 2026" },
                ]}
              />
            }
          >
            <span className="text-sm font-medium">Desk 3</span>
          </Hint>
        </Row>
      </Panel>
    </>
  );
}

export function SonnerDemo() {
  return (
    <Panel title="toast()">
      <Row>
        <Button variant="outline" onClick={() => toast("Default toast")}>
          Default
        </Button>
        <Button
          variant="outline"
          onClick={() => toast.success("Location saved")}
        >
          Success
        </Button>
        <Button variant="outline" onClick={() => toast.info("Heads up")}>
          Info
        </Button>
        <Button
          variant="outline"
          onClick={() => toast.warning("Check your input")}
        >
          Warning
        </Button>
        <Button
          variant="outline"
          onClick={() => toast.error("Something went wrong")}
        >
          Error
        </Button>
      </Row>
    </Panel>
  );
}

export function SeparatorDemo() {
  return (
    <Panel>
      <div className="flex h-6 items-center gap-3 text-sm">
        <span>Left</span>
        <Separator orientation="vertical" />
        <span>Right</span>
      </div>
      <Separator />
    </Panel>
  );
}

export function SkeletonDemo() {
  return (
    <Panel>
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    </Panel>
  );
}

export function SpinnerDemo() {
  return (
    <Panel>
      <Row label="size">
        <Spinner />
        <Spinner className="size-6" />
        <Spinner className="size-8 text-primary" />
      </Row>
    </Panel>
  );
}
