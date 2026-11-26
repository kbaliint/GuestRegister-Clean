import { ValidateIf, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class UpdateSignatureDto {
  @ValidateIf(() => process.env.DEMO_MODE !== 'true')
  @IsString()
  @Matches(/^[0-9]{4}$/, { message: 'A kártyaszámnak pontosan négy számjegyből kell állnia.' })
  cardNumber: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100_000, {
    message: 'Az aláírás mérete túl nagy.',
  })
  @Matches(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/, {
    message: 'Az aláírásnak Base64 formátumú PNG-képnek kell lennie.',
  })
  signature: string;
}
