import { ArrayUnique, Equals, IsArray, IsInt } from 'class-validator';

export class AcceptDeclarationsDto {
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  declarationPointIds: number[];

  @Equals(true)
  privacyNoticeAccepted: true;
}
