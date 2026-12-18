"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/components/providers/language-provider";
import { LANGUAGE_OPTIONS, findLanguageOption } from "@/components/providers/language-options";
import { Card } from "@/components/ui/card";

const languageFormSchema = z.object({
  // Option ids from LANGUAGE_OPTIONS: "uz", "uz-new" (2026 alphabet), "ru", "en", "tr".
  language: z.string().refine((id) => LANGUAGE_OPTIONS.some((o) => o.id === id)),
});

type LanguageFormValues = z.infer<typeof languageFormSchema>;

export function LanguageForm() {
  const { lang, uzScript, setLang } = useLanguage();
  const { toast } = useToast();

  const form = useForm<LanguageFormValues>({
    resolver: zodResolver(languageFormSchema),
    defaultValues: {
      language: findLanguageOption(lang, uzScript).id,
    },
  });

  function onSubmit(data: LanguageFormValues) {
    const option = LANGUAGE_OPTIONS.find((o) => o.id === data.language) ?? LANGUAGE_OPTIONS[0];
    setLang(option.lang, option.uzScript);
    toast({
      title: "Language updated",
      description: "Your language preference has been saved.",
      variant: "success",
    });
  }

  return (
    <Card className="p-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-md space-y-6">
          <FormField
            control={form.control}
            name="language"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Language</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a language" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {LANGUAGE_OPTIONS.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {/* data-uz-keep: "O'zbek" must not turn into "Özbek" in the new-alphabet view */}
                        <span data-uz-keep lang={o.labelLang}>
                          {o.badge ? `${o.label} (${o.badge})` : o.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  This is the language that will be used in the dashboard.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit">Update language</Button>
        </form>
      </Form>
    </Card>
  );
}
