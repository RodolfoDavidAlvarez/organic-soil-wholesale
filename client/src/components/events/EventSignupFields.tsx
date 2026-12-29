import { Input } from "@/components/ui/input";
import {
  EVENT_CUSTOMER_TYPES,
  EVENT_GARDENING_FOCUS,
  EVENT_HEARD_ABOUT,
} from "@shared/eventIntake.js";

export type EventIntakeValues = {
  customerType: string;
  zipCode: string;
  heardAbout: string;
  gardeningFocus: string;
};

export type EventIntakeErrors = {
  customerType?: string;
  zipCode?: string;
};

export function EventSignupFields({
  idPrefix,
  values,
  errors,
  onChange,
}: {
  idPrefix: string;
  values: EventIntakeValues;
  errors?: EventIntakeErrors;
  onChange: (patch: Partial<EventIntakeValues>) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`${idPrefix}-customer-type`} className="mb-2 block text-sm font-semibold">
          Who are you?
        </label>
        <select
          id={`${idPrefix}-customer-type`}
          value={values.customerType}
          onChange={(event) => onChange({ customerType: event.target.value })}
          className="flex h-12 w-full rounded-md border border-input bg-background px-3 text-sm"
          aria-invalid={Boolean(errors?.customerType)}
          required
        >
          <option value="">Select one</option>
          {EVENT_CUSTOMER_TYPES.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
        {errors?.customerType ? <p role="alert" className="mt-1 text-sm text-red-700">{errors.customerType}</p> : null}
      </div>
      <div>
        <label htmlFor={`${idPrefix}-zip`} className="mb-2 block text-sm font-semibold">
          ZIP code
        </label>
        <Input
          id={`${idPrefix}-zip`}
          value={values.zipCode}
          onChange={(event) => onChange({ zipCode: event.target.value.replace(/\D/g, "").slice(0, 5) })}
          autoComplete="postal-code"
          inputMode="numeric"
          maxLength={5}
          required
          className="h-12"
          aria-invalid={Boolean(errors?.zipCode)}
        />
        {errors?.zipCode ? <p role="alert" className="mt-1 text-sm text-red-700">{errors.zipCode}</p> : null}
      </div>
      <div>
        <label htmlFor={`${idPrefix}-heard`} className="mb-2 block text-sm font-semibold">
          How did you hear about us? <span className="font-normal text-[#6a776e]">Optional</span>
        </label>
        <select
          id={`${idPrefix}-heard`}
          value={values.heardAbout}
          onChange={(event) => onChange({ heardAbout: event.target.value })}
          className="flex h-12 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select one</option>
          {EVENT_HEARD_ABOUT.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefix}-focus`} className="mb-2 block text-sm font-semibold">
          Gardening focus <span className="font-normal text-[#6a776e]">Optional</span>
        </label>
        <select
          id={`${idPrefix}-focus`}
          value={values.gardeningFocus}
          onChange={(event) => onChange({ gardeningFocus: event.target.value })}
          className="flex h-12 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select one</option>
          {EVENT_GARDENING_FOCUS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
