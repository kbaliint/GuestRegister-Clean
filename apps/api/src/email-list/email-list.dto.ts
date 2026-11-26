import { Transform } from 'class-transformer';
import { IsEmail, Matches, MaxLength } from 'class-validator';

export class EmailAddressDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Matches(/^[^;]+$/)
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class EditEmailAddressDto extends EmailAddressDto {
  @Matches(/^[^;]+$/)
  @IsEmail()
  @MaxLength(254)
  previousEmail!: string;
}
